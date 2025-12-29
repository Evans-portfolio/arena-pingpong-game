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
    // Only host can pause
    if (room.hostPlayerId !== playerId) {
      websocketManager.sendError(playerId, 'NOT_HOST', 'Only the host can pause the game');
      return;
    }

    room.sessionState.pauseGame(playerId);
  }

  handleResumeGame(room, playerId) {
    // Only host can resume
    if (room.hostPlayerId !== playerId) {
      websocketManager.sendError(playerId, 'NOT_HOST', 'Only the host can resume the game');
      return;
    }

    room.sessionState.resumeGame(playerId);
  }

  handleQuitGame(room, playerId) {
    // Only host can quit
    if (room.hostPlayerId !== playerId) {
      websocketManager.sendError(playerId, 'NOT_HOST', 'Only the host can quit the game');
      return;
    }

    room.sessionState.endGame(null); // No winner, just quit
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
}

module.exports = new MessageRouter();
