/**
 * Game State
 * Authoritative game state snapshot and management
 */

const websocketManager = require('../network/websocketManager');
const playerManager = require('../session/playerManager');
const MessageType = require('../network/messageTypes');
const { PlayerSide, InputAction } = require('../../shared/enums');
const config = require('../../shared/config');
const Timer = require('../utils/timer');

class GameState {
  constructor() {
    this.ball = null;
    this.paddles = new Map(); // side -> paddle state
    this.playerInputs = new Map(); // playerId -> current input
    this.timer = new Timer();
    this.updateInterval = null;
    this.activeModes = [];
    this.countdownStarted = false;
    this.ballLaunched = false;
  }

  /**
   * Initialize game state for new game
   */
  initialize(sideAssignments, modes) {
    console.log('[GameState] Initializing game state...');

    this.activeModes = modes || [];
    this.countdownStarted = false;
    this.ballLaunched = false;

    // Initialize ball at center
    this.ball = {
      x: config.ARENA_WIDTH / 2,
      y: config.ARENA_HEIGHT / 2,
      velocityX: 0,
      velocityY: 0,
      size: this.getBallSize(),
      speed: config.BALL_INITIAL_SPEED
    };

    // Initialize paddles for each side
    this.paddles.clear();
    for (const [side, playerId] of sideAssignments.entries()) {
      this.paddles.set(side, this.createPaddle(side));
    }

    // Clear inputs
    this.playerInputs.clear();

    console.log('[GameState] Game state initialized');
  }

  /**
   * Create paddle for a side
   */
  createPaddle(side) {
    const dimensions = this.getPaddleDimensions();
    const paddle = {
      side,
      width: dimensions.width,
      height: dimensions.height,
      x: 0,
      y: 0,
      velocityX: 0,
      velocityY: 0
    };

    // Position paddle based on side
    switch (side) {
      case PlayerSide.LEFT:
        paddle.x = config.PADDLE_EDGE_MARGIN;
        paddle.y = config.ARENA_HEIGHT / 2 - paddle.height / 2;
        break;
      case PlayerSide.RIGHT:
        paddle.x = config.ARENA_WIDTH - config.PADDLE_EDGE_MARGIN - paddle.width;
        paddle.y = config.ARENA_HEIGHT / 2 - paddle.height / 2;
        break;
      case PlayerSide.TOP:
        paddle.x = config.ARENA_WIDTH / 2 - paddle.height / 2; // Note: height becomes width for top/bottom
        paddle.y = config.PADDLE_EDGE_MARGIN;
        break;
      case PlayerSide.BOTTOM:
        paddle.x = config.ARENA_WIDTH / 2 - paddle.height / 2;
        paddle.y = config.ARENA_HEIGHT - config.PADDLE_EDGE_MARGIN - paddle.width;
        break;
    }

    return paddle;
  }

  /**
   * Get ball size based on active modes
   */
  getBallSize() {
    const modeManager = require('../session/modeManager');
    return modeManager.getBallSize(config.BALL_SIZE);
  }

  /**
   * Get paddle dimensions based on active modes
   */
  getPaddleDimensions() {
    const modeManager = require('../session/modeManager');
    return modeManager.getPaddleDimensions(config.PADDLE_WIDTH, config.PADDLE_HEIGHT);
  }

  /**
   * Start the game loop
   */
  start() {
    console.log('[GameState] Starting game loop...');

    this.timer.start();

    // Start countdown before launching ball
    setTimeout(() => {
      this.launchBall();
    }, config.COUNTDOWN_SECONDS * 1000);

    // Start update loop
    this.updateInterval = setInterval(() => {
      this.update();
      this.broadcast();
    }, 1000 / config.TICK_RATE);
  }

  /**
   * Launch ball in random direction
   */
  launchBall() {
    if (this.ballLaunched) return;

    const angle = (Math.random() * Math.PI / 2) - Math.PI / 4; // -45 to +45 degrees
    const direction = Math.random() < 0.5 ? 1 : -1; // Left or right

    this.ball.velocityX = Math.cos(angle) * this.ball.speed * direction;
    this.ball.velocityY = Math.sin(angle) * this.ball.speed;
    this.ballLaunched = true;

    console.log('[GameState] Ball launched!');
  }

  /**
   * Pause the game loop
   */
  pause() {
    console.log('[GameState] Pausing game loop...');
    if (this.updateInterval) {
      clearInterval(this.updateInterval);
      this.updateInterval = null;
    }
    this.timer.pause();
  }

  /**
   * Resume the game loop
   */
  resume() {
    console.log('[GameState] Resuming game loop...');
    this.timer.resume();

    this.updateInterval = setInterval(() => {
      this.update();
      this.broadcast();
    }, 1000 / config.TICK_RATE);
  }

  /**
   * Stop the game loop
   */
  stop() {
    console.log('[GameState] Stopping game loop...');
    if (this.updateInterval) {
      clearInterval(this.updateInterval);
      this.updateInterval = null;
    }
    this.timer.reset();
  }

  /**
   * Update game state (physics will be handled by Person 2)
   */
  update() {
    // Update paddle positions based on input
    this.updatePaddles();

    // Ball physics would be handled here (Person 2's responsibility)
    // For now, just basic movement
    if (this.ballLaunched) {
      this.ball.x += this.ball.velocityX;
      this.ball.y += this.ball.velocityY;

      // Basic boundary collision (Person 2 will implement proper physics)
      if (this.ball.x < 0 || this.ball.x > config.ARENA_WIDTH) {
        this.ball.velocityX *= -1;
      }
      if (this.ball.y < 0 || this.ball.y > config.ARENA_HEIGHT) {
        this.ball.velocityY *= -1;
      }
    }
  }

  /**
   * Update paddle positions based on player input
   */
  updatePaddles() {
    for (const [side, paddle] of this.paddles.entries()) {
      const player = playerManager.getPlayerBySide(side);
      if (!player) continue;

      const input = this.playerInputs.get(player.id);
      if (!input) continue;

      // Update paddle velocity based on input
      switch (side) {
        case PlayerSide.LEFT:
        case PlayerSide.RIGHT:
          // Vertical movement
          if (input === InputAction.MOVE_UP) {
            paddle.velocityY = -config.PADDLE_SPEED;
          } else if (input === InputAction.MOVE_DOWN) {
            paddle.velocityY = config.PADDLE_SPEED;
          } else if (input === InputAction.STOP) {
            paddle.velocityY = 0;
          }
          break;

        case PlayerSide.TOP:
        case PlayerSide.BOTTOM:
          // Horizontal movement
          if (input === InputAction.MOVE_LEFT) {
            paddle.velocityX = -config.PADDLE_SPEED;
          } else if (input === InputAction.MOVE_RIGHT) {
            paddle.velocityX = config.PADDLE_SPEED;
          } else if (input === InputAction.STOP) {
            paddle.velocityX = 0;
          }
          break;
      }

      // Update position
      paddle.x += paddle.velocityX;
      paddle.y += paddle.velocityY;

      // Keep paddle in bounds
      this.constrainPaddle(paddle, side);
    }
  }

  /**
   * Keep paddle within arena bounds
   */
  constrainPaddle(paddle, side) {
    switch (side) {
      case PlayerSide.LEFT:
      case PlayerSide.RIGHT:
        paddle.y = Math.max(0, Math.min(config.ARENA_HEIGHT - paddle.height, paddle.y));
        break;
      case PlayerSide.TOP:
      case PlayerSide.BOTTOM:
        paddle.x = Math.max(0, Math.min(config.ARENA_WIDTH - paddle.height, paddle.x));
        break;
    }
  }

  /**
   * Handle player input
   */
  handlePlayerInput(playerId, action, timestamp) {
    this.playerInputs.set(playerId, action);
  }

  /**
   * Broadcast game state to all clients
   */
  broadcast() {
    const state = this.getState();
    websocketManager.broadcast(MessageType.GAME_STATE, state);
  }

  /**
   * Get current game state snapshot
   */
  getState() {
    const paddlesObj = {};
    for (const [side, paddle] of this.paddles.entries()) {
      paddlesObj[side] = { ...paddle };
    }

    return {
      timestamp: Date.now(),
      ball: { ...this.ball },
      paddles: paddlesObj,
      scores: playerManager.getScores(),
      lives: playerManager.getLives(),
      timer: this.timer.getElapsed()
    };
  }
}

module.exports = new GameState();
