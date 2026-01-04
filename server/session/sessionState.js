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
    this.pausedBy = null; // Track who paused the game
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
    // Fix: Send as Map { side: name } for client HUD
    const players = {};
    this.playerManager.getAllPlayers().forEach(p => {
      if (p.side) players[p.side] = p.name;
    });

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

    // Get player name for display
    const player = this.playerManager.getPlayer(pausedBy);
    const pausedByName = player ? player.name : 'A player';

    console.log('[SessionState] Game paused by', pausedByName);

    this.state = SessionState.PAUSED;
    this.pauseTime = Date.now();
    this.pausedBy = pausedBy; // Track who paused

    // Stop game loop
    this.gameState.pause();

    // Broadcast pause with name and ID
    this.websocketManager.broadcastToRoom(this.roomId, MessageType.GAME_PAUSED, {
      pausedBy: pausedByName,
      pausedById: pausedBy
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

    // Get player name for display
    const player = this.playerManager.getPlayer(resumedBy);
    const resumedByName = player ? player.name : 'A player';

    console.log('[SessionState] Game resumed by', resumedByName);

    this.state = SessionState.RUNNING;
    this.pausedBy = null; // Clear paused state

    // Resume game loop
    this.gameState.resume();

    // Broadcast resume with name
    this.websocketManager.broadcastToRoom(this.roomId, MessageType.GAME_RESUMED, {
      resumedBy: resumedByName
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

    // ACCURACY FIX: Use the authoritative timer to ignore countdown duration
    const duration = this.gameState.timer.getElapsed();

    // Stop game loop
    this.gameState.stop();

    // Get all players for final scores
    const players = this.playerManager.getAllPlayers();

    // Find winner player object
    const winnerPlayer = winnerId ? players.find(p => p.id === winnerId) : null;

    // Broadcast game ended with full winner object and detailed scores
    this.websocketManager.broadcastToRoom(this.roomId, MessageType.GAME_ENDED, {
      winner: winnerPlayer ? {
        id: winnerPlayer.id,
        username: winnerPlayer.username || winnerPlayer.name,
        score: winnerPlayer.score,
        survivalTime: winnerPlayer.survivalTime
      } : null,
      finalScores: players.map(p => ({
        id: p.id,
        username: p.username || p.name,
        score: p.score,
        lives: p.lives,
        survivalTime: p.survivalTime
      })),
      duration: duration
    });

    // Reset immediately for next game
    this.reset();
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
    // Return high-precision timer instead of Date subtraction
    return this.gameState.timer.getElapsed();
  }
}

module.exports = SessionStateManager;

