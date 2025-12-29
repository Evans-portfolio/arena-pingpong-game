/**
 * Session State Manager
 * Manages overall session state: waiting / running / paused / ended
 */

const { SessionState } = require('../../shared/enums');
const modeManager = require('./modeManager');
const MessageType = require('../network/messageTypes');

class SessionStateManager {
  constructor() {
    this.state = SessionState.WAITING;
    this.gameState = null; // Will be injected
    this.lobbyManager = null; // Will be injected
    this.playerManager = null;
    this.websocketManager = null;
    this.roomId = null;
    this.gameStartTime = null;
    this.pauseTime = null;
  }

  /**
   * Initialize with dependencies
   */
  initialize(dependencies) {
    this.gameState = dependencies.gameState;
    this.lobbyManager = dependencies.lobbyManager;
    this.playerManager = dependencies.playerManager;
    this.websocketManager = dependencies.websocketManager;
    this.roomId = dependencies.roomId;
    this.room = dependencies.room; // Store reference to room for settings
    console.log('[SessionState] Initialized for room', this.roomId);
  }

  /**
   * Start the game
   */
  startGame() {
    if (this.state === SessionState.RUNNING) {
      console.warn('[SessionState] Game already running');
      return;
    }

    console.log('[SessionState] Starting game...');

    // Assign sides to players
    this.playerManager.assignSides();

    // Get room settings
    const settings = this.room ? this.room.getSettings() : { ballSpeed: 1.0, timeLimit: 0 };

    // Initialize game state
    this.gameState.initialize(
      this.playerManager.getSideAssignments(),
      modeManager.getActiveModes(),
      settings
    );

    // Change state
    this.state = SessionState.RUNNING;
    this.gameStartTime = Date.now();

    // Broadcast game started
    const players = this.playerManager.getAllPlayers().map(p => ({
      id: p.id,
      name: p.name,
      side: p.side
    }));

    this.websocketManager.broadcastToRoom(this.roomId, MessageType.GAME_STARTED, {
      countdown: 3, // 3 second countdown before ball launches
      players,
      modes: modeManager.getSelectedModes()
    });

    // Start game loop
    this.gameState.start();
  }

  /**
   * Pause the game
   */
  pauseGame(pausedBy) {
    if (this.state !== SessionState.RUNNING) {
      console.warn('[SessionState] Cannot pause - game not running');
      return;
    }

    console.log('[SessionState] Game paused by', pausedBy);

    this.state = SessionState.PAUSED;
    this.pauseTime = Date.now();

    // Stop game loop
    this.gameState.pause();

    // Broadcast pause
    this.websocketManager.broadcastToRoom(this.roomId, MessageType.GAME_PAUSED, {
      pausedBy
    });
  }

  /**
   * Resume the game
   */
  resumeGame(resumedBy) {
    if (this.state !== SessionState.PAUSED) {
      console.warn('[SessionState] Cannot resume - game not paused');
      return;
    }

    console.log('[SessionState] Game resumed by', resumedBy);

    this.state = SessionState.RUNNING;

    // Resume game loop
    this.gameState.resume();

    // Broadcast resume
    this.websocketManager.broadcastToRoom(this.roomId, MessageType.GAME_RESUMED, {
      resumedBy
    });
  }

  /**
   * End the game
   */
  endGame(winnerId) {
    if (this.state === SessionState.ENDED || this.state === SessionState.WAITING) {
      console.warn('[SessionState] Game not in progress');
      return;
    }

    console.log('[SessionState] Game ended. Winner:', winnerId || 'None');

    this.state = SessionState.ENDED;
    const duration = this.gameStartTime ? (Date.now() - this.gameStartTime) / 1000 : 0;

    // Stop game loop
    this.gameState.stop();

    // Get final scores
    const finalScores = this.playerManager.getScores();

    // Broadcast game ended
    this.websocketManager.broadcastToRoom(this.roomId, MessageType.GAME_ENDED, {
      winner: winnerId,
      finalScores,
      duration
    });

    // Reset for next game
    setTimeout(() => {
      this.reset();
    }, 5000); // Wait 5 seconds before resetting
  }

  /**
   * Reset to waiting state
   */
  reset() {
    console.log('[SessionState] Resetting to lobby');

    this.state = SessionState.WAITING;
    this.gameStartTime = null;
    this.pauseTime = null;

    // Reset lobby
    this.lobbyManager.reset();

    // Reset player stats
    this.playerManager.resetStats();
  }

  /**
   * Get current state
   */
  getState() {
    return this.state;
  }

  /**
   * Check if waiting
   */
  isWaiting() {
    return this.state === SessionState.WAITING;
  }

  /**
   * Check if running
   */
  isRunning() {
    return this.state === SessionState.RUNNING;
  }

  /**
   * Check if paused
   */
  isPaused() {
    return this.state === SessionState.PAUSED;
  }

  /**
   * Check if ended
   */
  isEnded() {
    return this.state === SessionState.ENDED;
  }

  /**
   * Get game duration in seconds
   */
  getGameDuration() {
    if (!this.gameStartTime) return 0;

    if (this.state === SessionState.RUNNING) {
      return (Date.now() - this.gameStartTime) / 1000;
    } else if (this.state === SessionState.PAUSED && this.pauseTime) {
      return (this.pauseTime - this.gameStartTime) / 1000;
    }

    return 0;
  }
}

module.exports = SessionStateManager;
