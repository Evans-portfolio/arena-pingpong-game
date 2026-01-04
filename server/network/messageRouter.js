/**
 * Message Router
 * Routes incoming messages to appropriate handlers based on rooms
 */

const MessageType = require('./messageTypes');
const websocketManager = require('./websocketManager');

class MessageRouter {
  constructor() {
    this.roomManager = null;
  }

  /**
   * Initialize with dependencies
   */
  initialize(roomManager) {
    this.roomManager = roomManager;
    console.log('[MessageRouter] Initialized');
  }

  /**
   * Route incoming message to appropriate handler
   */
  route(playerId, roomId, message) {
    const { type, payload } = message;

    // Get room
    const room = this.roomManager.getRoom(roomId);
    if (!room) {
      console.warn(`[MessageRouter] Message from player in non-existent room: ${roomId}`);
      return;
    }

    try {
      switch (type) {
        // Lobby messages
        case MessageType.READY:
          this.handleReady(room, playerId);
          break;

        case MessageType.UNREADY:
          this.handleUnready(room, playerId);
          break;

        case MessageType.SELECT_MODE:
          this.handleSelectMode(room, playerId, payload);
          break;

        case MessageType.START_GAME:
          this.handleStartGame(room, playerId);
          break;

        // Game control messages
        case MessageType.INPUT:
          this.handleInput(room, playerId, payload);
          break;

        case MessageType.PAUSE_GAME:
          this.handlePauseGame(room, playerId);
          break;

        case MessageType.RESUME_GAME:
          this.handleResumeGame(room, playerId);
          break;

        case MessageType.QUIT_GAME:
          this.handleQuitGame(room, playerId);
          break;

        case MessageType.LEAVE:
          this.handleLeave(room, playerId);
          break;

        case MessageType.UPDATE_SETTINGS:
          this.handleUpdateSettings(room, playerId, payload);
          break;

        case MessageType.READY_FOR_REMATCH:
          this.handleReadyForRematch(room, playerId);
          break;

        default:
          console.warn(`[MessageRouter] Unknown message type: ${type}`);
          websocketManager.sendError(playerId, 'UNKNOWN_MESSAGE', `Unknown message type: ${type}`);
      }
    } catch (error) {
      console.error(`[MessageRouter] Error handling message type ${type}:`, error);
      websocketManager.sendError(playerId, 'SERVER_ERROR', 'An error occurred processing your request');
    }
  }

  // ===== Message Handlers =====

  handleReady(room, playerId) {
    room.lobbyManager.setPlayerReady(playerId, true);
  }

  handleUnready(room, playerId) {
    room.lobbyManager.setPlayerReady(playerId, false);
  }

  handleSelectMode(room, playerId, payload) {
    const { mode, enabled } = payload;

    if (!mode || typeof enabled !== 'boolean') {
      websocketManager.sendError(playerId, 'INVALID_PAYLOAD', 'Invalid mode selection payload');
      return;
    }

    room.lobbyManager.setMode(mode, enabled, playerId);
  }

  handleStartGame(room, playerId) {
    // Only host can start game
    if (room.hostPlayerId !== playerId) {
      websocketManager.sendError(playerId, 'NOT_HOST', 'Only the host can start the game');
      return;
    }

    // Check if we can start
    if (!room.lobbyManager.canStartGame()) {
      websocketManager.sendError(playerId, 'CANNOT_START', 'Not enough ready players to start');
      return;
    }

    // Start game
    room.sessionState.startGame();
  }

  handleInput(room, playerId, payload) {
    const { action, timestamp } = payload;

    if (!action) {
      return; // Ignore invalid input
    }

    // Only accept input during running game
    if (!room.sessionState.isRunning()) {
      return;
    }

    // Forward to game state
    room.gameState.handlePlayerInput(playerId, action, timestamp);
  }

  handlePauseGame(room, playerId) {
    // Any player can pause
    room.sessionState.pauseGame(playerId);
  }

  handleResumeGame(room, playerId) {
    // Only the player who paused can resume
    if (room.sessionState.pausedBy !== playerId) {
      websocketManager.sendError(playerId, 'NOT_PAUSER', 'Only the player who paused can resume');
      return;
    }

    room.sessionState.resumeGame(playerId);
  }

  handleQuitGame(room, playerId) {
    // Get player name for broadcast
    const player = room.playerManager.getPlayer(playerId);
    const playerName = player ? player.name : 'A player';

    console.log(`[MessageRouter] ${playerName} quitting game`);

    // Eliminate player (burn all lives)
    if (player) {
      player.lives = 0;
      player.eliminated = true;
      player.survivalTime = room.gameState.timer.getElapsed();
    }

    // Broadcast quit message
    room.websocketManager.broadcastToRoom(room.roomId, 'player_quit', {
      playerId,
      playerName
    });

    // If this was the host, transfer host to another player
    if (room.hostPlayerId === playerId) {
      const remainingPlayers = room.playerManager.getAllPlayers().filter(p => !p.eliminated && p.id !== playerId);
      if (remainingPlayers.length > 0) {
        room.hostPlayerId = remainingPlayers[0].id;
        room.lobbyManager.hostId = remainingPlayers[0].id;
        console.log(`[MessageRouter] Host transferred to ${remainingPlayers[0].name}`);
      }
    }

    // If paused by this player, auto-resume
    if (room.sessionState.pausedBy === playerId && room.sessionState.isPaused()) {
      console.log(`[MessageRouter] Auto-resuming game (pauser quit)`);
      room.sessionState.state = 'running';
      room.sessionState.pausedBy = null;
      room.gameState.resume();
      room.websocketManager.broadcastToRoom(room.roomId, 'game_resumed', {
        resumedBy: 'System (pauser quit)'
      });
    }

    // Check if game should end (only 1 or 0 players left)
    const alivePlayers = room.playerManager.getAllPlayers().filter(p => !p.eliminated);
    if (alivePlayers.length <= 1) {
      room.gameState.endGame();
    }
  }

  handleLeave(room, playerId) {
    // This will trigger disconnect which is already handled
    const player = websocketManager.getPlayer(playerId);
    if (player && player.ws) {
      player.ws.close();
    }
  }

  handleUpdateSettings(room, playerId, payload) {
    // Only host can update settings
    if (room.hostPlayerId !== playerId) {
      websocketManager.sendError(playerId, 'NOT_HOST', 'Only the host can update game settings');
      return;
    }

    // Can only update settings in lobby (before game starts)
    if (room.sessionState.getState() !== 'waiting') {
      websocketManager.sendError(playerId, 'GAME_STARTED', 'Cannot change settings once game has started');
      return;
    }

    // Validate and update settings
    if (payload.ballSpeed !== undefined) {
      const ballSpeed = parseFloat(payload.ballSpeed);
      if (ballSpeed >= 0.5 && ballSpeed <= 2.0) {
        room.updateSetting('ballSpeed', ballSpeed);
      }
    }

    if (payload.timeLimit !== undefined) {
      const timeLimit = parseInt(payload.timeLimit);
      if (timeLimit >= 0 && timeLimit <= 600) {
        room.updateSetting('timeLimit', timeLimit);
      }
    }
  }

  handleReadyForRematch(room, playerId) {
    console.log(`[MessageRouter] Player ${playerId} ready for rematch in room ${room.roomId}`);

    // Reset room for rematch
    room.resetForRematch();

    // Mark player as ready
    room.lobbyManager.setPlayerReady(playerId, true);

    // Broadcast lobby update to all players
    room.lobbyManager.broadcastLobbyUpdate();
  }
}

module.exports = new MessageRouter();
