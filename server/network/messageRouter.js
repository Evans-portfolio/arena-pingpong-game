/**
 * Message Router
 * Routes incoming messages to appropriate handlers
 */

const MessageType = require('./messageTypes');
const websocketManager = require('./websocketManager');

class MessageRouter {
  constructor() {
    this.lobbyManager = null;
    this.gameState = null;
    this.sessionState = null;
  }

  /**
   * Initialize with dependencies
   */
  initialize(dependencies) {
    this.lobbyManager = dependencies.lobbyManager;
    this.gameState = dependencies.gameState;
    this.sessionState = dependencies.sessionState;
    console.log('[MessageRouter] Initialized');
  }

  /**
   * Route incoming message to appropriate handler
   */
  route(playerId, message) {
    const { type, payload } = message;

    // Verify player exists
    const player = websocketManager.getPlayer(playerId);
    if (!player) {
      console.warn(`[MessageRouter] Message from unknown player: ${playerId}`);
      return;
    }

    try {
      switch (type) {
        // Lobby messages
        case MessageType.READY:
          this.handleReady(playerId);
          break;

        case MessageType.UNREADY:
          this.handleUnready(playerId);
          break;

        case MessageType.SELECT_MODE:
          this.handleSelectMode(playerId, payload);
          break;

        case MessageType.START_GAME:
          this.handleStartGame(playerId);
          break;

        // Game control messages
        case MessageType.INPUT:
          this.handleInput(playerId, payload);
          break;

        case MessageType.PAUSE_GAME:
          this.handlePauseGame(playerId);
          break;

        case MessageType.RESUME_GAME:
          this.handleResumeGame(playerId);
          break;

        case MessageType.QUIT_GAME:
          this.handleQuitGame(playerId);
          break;

        case MessageType.LEAVE:
          this.handleLeave(playerId);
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

  // ===== Event Handlers =====

  /**
   * Handle player join (called by WebSocketManager)
   */
  onPlayerJoin(playerId, playerName, isHost) {
    this.lobbyManager.addPlayer(playerId, playerName, isHost);
  }

  /**
   * Handle player leave
   */
  onPlayerLeave(playerId) {
    this.lobbyManager.removePlayer(playerId);
  }

  /**
   * Handle player timeout
   */
  onPlayerTimeout(playerId) {
    this.lobbyManager.removePlayer(playerId);
  }

  /**
   * Handle host transfer
   */
  onHostTransfer(newHostId) {
    this.lobbyManager.setHost(newHostId);
  }

  // ===== Message Handlers =====

  handleReady(playerId) {
    this.lobbyManager.setPlayerReady(playerId, true);
  }

  handleUnready(playerId) {
    this.lobbyManager.setPlayerReady(playerId, false);
  }

  handleSelectMode(playerId, payload) {
    const { mode, enabled } = payload;

    if (!mode || typeof enabled !== 'boolean') {
      websocketManager.sendError(playerId, 'INVALID_PAYLOAD', 'Invalid mode selection payload');
      return;
    }

    this.lobbyManager.setMode(mode, enabled, playerId);
  }

  handleStartGame(playerId) {
    // Only host can start game
    if (!websocketManager.isHost(playerId)) {
      websocketManager.sendError(playerId, 'NOT_HOST', 'Only the host can start the game');
      return;
    }

    // Check if we can start
    if (!this.lobbyManager.canStartGame()) {
      websocketManager.sendError(playerId, 'CANNOT_START', 'Not enough ready players to start');
      return;
    }

    // Start game
    this.sessionState.startGame();
  }

  handleInput(playerId, payload) {
    const { action, timestamp } = payload;

    if (!action) {
      return; // Ignore invalid input
    }

    // Only accept input during running game
    if (!this.sessionState.isRunning()) {
      return;
    }

    // Forward to game state
    this.gameState.handlePlayerInput(playerId, action, timestamp);
  }

  handlePauseGame(playerId) {
    // Only host can pause
    if (!websocketManager.isHost(playerId)) {
      websocketManager.sendError(playerId, 'NOT_HOST', 'Only the host can pause the game');
      return;
    }

    this.sessionState.pauseGame(playerId);
  }

  handleResumeGame(playerId) {
    // Only host can resume
    if (!websocketManager.isHost(playerId)) {
      websocketManager.sendError(playerId, 'NOT_HOST', 'Only the host can resume the game');
      return;
    }

    this.sessionState.resumeGame(playerId);
  }

  handleQuitGame(playerId) {
    // Only host can quit
    if (!websocketManager.isHost(playerId)) {
      websocketManager.sendError(playerId, 'NOT_HOST', 'Only the host can quit the game');
      return;
    }

    this.sessionState.endGame(null); // No winner, just quit
  }

  handleLeave(playerId) {
    // This will trigger disconnect which is already handled
    const player = websocketManager.getPlayer(playerId);
    if (player && player.ws) {
      player.ws.close();
    }
  }

  /**
   * Get current game state (for reconnections)
   */
  getGameState() {
    if (this.sessionState.isRunning()) {
      return this.gameState.getState();
    }
    return null;
  }
}

module.exports = new MessageRouter();
