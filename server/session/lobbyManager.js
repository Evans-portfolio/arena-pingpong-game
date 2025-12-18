/**
 * Lobby Manager
 * Manages player names, host, readiness, and lobby state
 */

const websocketManager = require('../network/websocketManager');
const playerManager = require('./playerManager');
const modeManager = require('./modeManager');
const MessageType = require('../network/messageTypes');
const config = require('../../shared/config');

class LobbyManager {
  constructor() {
    this.hostId = null;
  }

  /**
   * Add player to lobby
   */
  addPlayer(playerId, playerName, isHost) {
    playerManager.addPlayer(playerId, playerName);

    if (isHost) {
      this.hostId = playerId;
    }

    // Broadcast player joined
    websocketManager.broadcast(MessageType.PLAYER_JOINED, {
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
    const player = playerManager.getPlayer(playerId);
    if (!player) return;

    const playerName = player.name;
    playerManager.removePlayer(playerId);

    // Broadcast player left
    websocketManager.broadcast(MessageType.PLAYER_LEFT, {
      playerId,
      playerName
    });

    // Send lobby update
    this.broadcastLobbyUpdate();
  }

  /**
   * Set player ready status
   */
  setPlayerReady(playerId, ready) {
    playerManager.setReady(playerId, ready);

    // Broadcast ready status
    const messageType = ready ? MessageType.PLAYER_READY : MessageType.PLAYER_UNREADY;
    websocketManager.broadcast(messageType, { playerId });

    // Send lobby update
    this.broadcastLobbyUpdate();
  }

  /**
   * Set game mode
   */
  setMode(mode, enabled, playerId) {
    if (modeManager.setMode(mode, enabled)) {
      // Broadcast mode selection
      websocketManager.broadcast(MessageType.MODE_SELECTED, {
        mode,
        enabled,
        selectedBy: playerId
      });

      // Send lobby update
      this.broadcastLobbyUpdate();
    }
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
    const playerCount = playerManager.getPlayerCount();
    const readyCount = playerManager.getReadyPlayers().length;

    // Need minimum players
    if (playerCount < config.MIN_PLAYERS_TO_START) {
      return false;
    }

    // All players must be ready (or just 1 player for solo)
    if (playerCount === 1) {
      return true; // Solo player doesn't need to ready
    }

    return readyCount === playerCount;
  }

  /**
   * Broadcast lobby update to all players
   */
  broadcastLobbyUpdate() {
    const players = playerManager.getAllPlayers().map(p => ({
      id: p.id,
      name: p.name,
      ready: p.ready
    }));

    const modes = modeManager.getSelectedModes();
    const canStart = this.canStartGame();

    websocketManager.broadcast(MessageType.LOBBY_UPDATE, {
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
      players: playerManager.getAllPlayers(),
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
    const players = playerManager.getAllPlayers();
    players.forEach(p => {
      playerManager.setReady(p.id, false);
    });

    // Reset modes
    modeManager.reset();

    // Broadcast update
    this.broadcastLobbyUpdate();
  }
}

module.exports = new LobbyManager();
