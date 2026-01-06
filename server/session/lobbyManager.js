/**
 * Lobby Manager
 * Manages player names, host, readiness, and lobby state
 */

const MessageType = require('../network/messageTypes');
const modeManager = require('./modeManager');

class LobbyManager {
  constructor() {
    this.hostId = null;
    this.playerManager = null;
    this.sessionState = null;
    this.websocketManager = null;
    this.room = null; // Reference to parent room
  }

  /**
   * Initialize with dependencies
   */
  initialize(dependencies) {
    this.playerManager = dependencies.playerManager;
    this.sessionState = dependencies.sessionState;
    this.websocketManager = dependencies.websocketManager;
    this.room = dependencies.room; // Store room reference
  }

  /**
   * Add player to lobby
   */
  addPlayer(playerId, playerName, isHost) {
    this.playerManager.addPlayer(playerId, playerName);

    if (isHost) {
      this.hostId = playerId;
    }

    // Broadcast player joined
    this.websocketManager.broadcastToRoom(this.roomId, MessageType.PLAYER_JOINED, {
      playerId,
      playerName,
      isHost
    });

    // Send lobby update to all players
    this.broadcastLobbyUpdate();
  }

  /**
   * Remove player from lobby
   */
  removePlayer(playerId) {
    const player = this.playerManager.getPlayer(playerId);
    if (!player) return;

    const playerName = player.name;
    const wasHost = playerId === this.hostId;

    this.playerManager.removePlayer(playerId);

    // If host left, transfer host to next player
    if (wasHost) {
      const remainingPlayers = this.playerManager.getAllPlayers();
      if (remainingPlayers.length > 0) {
        const newHost = remainingPlayers[0];
        this.hostId = newHost.id;
        console.log(`[LobbyManager] Host transferred to ${newHost.name} (${newHost.id})`);
      } else {
        this.hostId = null;
      }
    }

    // Broadcast player left
    this.websocketManager.broadcastToRoom(this.roomId, MessageType.PLAYER_LEFT, {
      playerId,
      playerName,
      wasHost,
      newHost: this.hostId
    });

    // Send lobby update
    this.broadcastLobbyUpdate();
  }

  /**
   * Set player ready status
   */
  setPlayerReady(playerId, ready) {
    this.playerManager.setReady(playerId, ready);

    // Broadcast ready status
    const messageType = ready ? MessageType.PLAYER_READY : MessageType.PLAYER_UNREADY;
    this.websocketManager.broadcastToRoom(this.roomId, messageType, { playerId });

    // Send lobby update
    this.broadcastLobbyUpdate();
  }

  /**
   * Set game mode
   */
  setMode(mode, enabled, playerId) {
    if (modeManager.setMode(mode, enabled)) {
      // Broadcast mode selection
      this.websocketManager.broadcastToRoom(this.roomId, MessageType.MODE_SELECTED, {
        mode,
        enabled,
        selectedBy: playerId
      });

      // Send lobby update
      this.broadcastLobbyUpdate();
    }
  }

  /**
   * Set room ID for broadcasting
   */
  setRoomId(roomId) {
    this.roomId = roomId;
  }

  /**
   * Set host
   */
  setHost(playerId) {
    this.hostId = playerId;
    this.broadcastLobbyUpdate();
  }

  /**
   * Check if game can start
   */
  canStartGame() {
    const playerCount = this.playerManager.getPlayerCount();
    const readyCount = this.playerManager.getReadyPlayers().length;

    // For solo mode: allow 1 player
    if (this.room && this.room.isSoloMode) {
      return playerCount === 1;
    }

    // For multiplayer mode: require 2-4 players
    if (playerCount < 2) {
      return false; // Multiplayer requires at least 2 players
    }

    // All players must be ready in multiplayer
    return readyCount === playerCount;
  }

  /**
   * Broadcast lobby update to all players
   */
  broadcastLobbyUpdate() {
    const players = this.playerManager.getAllPlayers().map(p => ({
      id: p.id,
      name: p.name,
      ready: p.ready
    }));

    const modes = modeManager.getSelectedModes();
    const canStart = this.canStartGame();

    this.websocketManager.broadcastToRoom(this.roomId, MessageType.LOBBY_UPDATE, {
      players,
      host: this.hostId,
      modes,
      canStart
    });
  }

  /**
   * Get lobby state
   */
  getLobbyState() {
    return {
      players: this.playerManager.getAllPlayers(),
      host: this.hostId,
      modes: modeManager.getSelectedModes(),
      canStart: this.canStartGame()
    };
  }

  /**
   * Reset lobby (after game ends)
   */
  reset() {
    // Reset ready status
    const players = this.playerManager.getAllPlayers();
    players.forEach(p => {
      this.playerManager.setReady(p.id, false);
    });

    // Reset modes
    modeManager.reset();

    // Broadcast update
    this.broadcastLobbyUpdate();
  }

  /**
   * Reset ready players (for rematch)
   * Keeps players in lobby, clears ready status
   */
  resetReadyPlayers() {
    const players = this.playerManager.getAllPlayers();
    players.forEach(p => {
      this.playerManager.setReady(p.id, false);
    });
  }
}

module.exports = LobbyManager;
