/**
 * Game State
 * Authoritative game state snapshot and management
 */

const MessageType = require('../network/messageTypes');
const { PlayerSide, InputAction } = require('../../shared/enums');
const config = require('../../shared/config');
const physicsEngine = require('./physicsEngine');
const rulesEngine = require('./rulesEngine');
const PowerUpManager = require('./powerUpManager');
const Timer = require('../utils/timer');

class GameState {
  constructor() {
    this.ball = null;
    this.paddles = new Map(); // side -> paddle state
    this.playerInputs = new Map(); // playerId -> current input
    this.timer = new Timer();
    this.powerUpManager = new PowerUpManager();
    this.activeSlowBallEffect = null; // Global slow ball effect { endTime, multiplier }
    this.updateInterval = null;
    this.activeModes = [];
    this.countdownStarted = false;
    this.ballLaunched = false;
    this.websocketManager = null;
    this.playerManager = null;
    this.roomId = null;
    this.sessionState = null;
  }

  /**
   * Set dependencies
   */
  setDependencies(websocketManager, playerManager, roomId, sessionState) {
    this.websocketManager = websocketManager;
    this.playerManager = playerManager;
    this.roomId = roomId;
    this.sessionState = sessionState;
  }

  /**
   * Initialize game state for new game
   */
  initialize(sideAssignments, modes, settings = {}) {
    console.log('[GameState] Initializing game state...');

    this.activeModes = modes || [];
    this.countdownStarted = false;
    this.ballLaunched = false;
    this.activeSlowBallEffect = null;

    // Store settings
    this.ballSpeedMultiplier = settings.ballSpeed || 1.0;
    this.timeLimit = settings.timeLimit || 0;

    console.log(`[GameState] Ball speed multiplier: ${this.ballSpeedMultiplier}x, Time limit: ${this.timeLimit}s`);

    // Initialize ball at center
    this.ball = {
      x: config.ARENA_WIDTH / 2,
      y: config.ARENA_HEIGHT / 2,
      velocityX: 0,
      velocityY: 0,
      size: this.getBallSize(),
      speed: config.BALL_INITIAL_SPEED * this.ballSpeedMultiplier,
      lastContactTime: Date.now(),
      lastToucherId: null // Track who last touched the ball
    };

    // Initialize power-up system
    this.powerUpManager.initialize();

    // Initialize paddles for each side
    this.paddles.clear();
    for (const [side, playerId] of sideAssignments.entries()) {
      this.paddles.set(side, this.createPaddle(side));
    }

    console.log('[GameState] Initialized paddles for sides:', Array.from(this.paddles.keys()));

    // Initialize all players
    const players = this.playerManager.getAllPlayers();
    for (const player of players) {
      rulesEngine.initializePlayer(player);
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
      baseWidth: dimensions.width, // Store base size for power-up calculations
      baseHeight: dimensions.height,
      x: 0,
      y: 0,
      velocityX: 0,
      velocityY: 0
    };

    // For TOP/BOTTOM paddles, swap width and height to make them horizontal
    if (side === PlayerSide.TOP || side === PlayerSide.BOTTOM) {
      const temp = paddle.width;
      paddle.width = paddle.height;
      paddle.height = temp;
      // Also swap base sizes
      const tempBase = paddle.baseWidth;
      paddle.baseWidth = paddle.baseHeight;
      paddle.baseHeight = tempBase;
    }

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
        paddle.x = config.ARENA_WIDTH / 2 - paddle.width / 2;
        paddle.y = config.PADDLE_EDGE_MARGIN;
        break;
      case PlayerSide.BOTTOM:
        paddle.x = config.ARENA_WIDTH / 2 - paddle.width / 2;
        paddle.y = config.ARENA_HEIGHT - config.PADDLE_EDGE_MARGIN - paddle.height;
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
   * Update game state with physics and rules
   */
  update() {
    const currentTime = Date.now();
    const deltaTime = 1; // Use 1 as multiplier (physics uses pixels per tick)

    // Update paddle positions based on input with dash support
    this.updatePaddles(currentTime);

    // Update dash status for all players
    const players = this.playerManager.getAllPlayers();
    for (const player of players) {
      rulesEngine.updateDashStatus(player, currentTime);
    }
    
    // Update power-up effects (remove expired ones)
    rulesEngine.updatePowerUpEffects(players, currentTime);
    
    // Check and clear expired Slow Ball effect
    if (this.activeSlowBallEffect && currentTime >= this.activeSlowBallEffect.endTime) {
      console.log(`[GameState] Slow Ball effect expired`);
      this.activeSlowBallEffect = null;
    }

    // Ball physics
    if (this.ballLaunched) {
      // Apply Slow Ball effect if active
      const slowBallMultiplier = this.activeSlowBallEffect ? this.activeSlowBallEffect.multiplier : 1.0;
      
      // Move ball (with slow ball effect if active)
      const effectiveDeltaTime = deltaTime * slowBallMultiplier;
      physicsEngine.updateBallPosition(this.ball, effectiveDeltaTime);
      
      // Apply Enlarge Paddle multiplier to paddle sizes
      for (const [side, paddle] of this.paddles.entries()) {
        const player = this.playerManager.getPlayerBySide(side);
        if (player) {
          const sizeMultiplier = rulesEngine.getPaddleSizeMultiplier(player);
          paddle.width = paddle.baseWidth * sizeMultiplier;
          paddle.height = paddle.baseHeight * sizeMultiplier;
        }
      }

      // Get alive player sides
      const aliveSides = rulesEngine.getAliveSides(players);

      // Check collisions (priority: paddle > wall > goal)
      const collision = physicsEngine.checkCollisions(this.ball, this.paddles, aliveSides, players);

      if (collision) {
        switch (collision.type) {
          case 'paddle':
            // Handle paddle hit
            rulesEngine.processPaddleHit(players, collision.side);
            this.ball.lastContactTime = currentTime;
            
            // Track ball ownership (last player to touch)
            const paddleOwner = this.playerManager.getPlayerBySide(collision.side);
            if (paddleOwner) {
              this.ball.lastToucherId = paddleOwner.id;
            }
            
            // Broadcast sound effect
            this.websocketManager.broadcastToRoom(this.roomId, MessageType.PLAY_SOUND, { sound: 'paddleHit' });
            break;

          case 'wall':
            // Wall bounce (eliminated player side or shield bounce)
            this.ball.lastContactTime = currentTime;
            
            // If shield was used, consume it
            if (collision.shieldUsed) {
              const shieldPlayer = players.find(p => p.side === collision.side);
              if (shieldPlayer) {
                rulesEngine.useShield(shieldPlayer);
              }
            }
            
            // Broadcast sound effect
            this.websocketManager.broadcastToRoom(this.roomId, MessageType.PLAY_SOUND, { sound: 'wallBounce' });
            break;

          case 'goal':
            // Process goal
            const goalResult = rulesEngine.processGoal(players, collision.side, this.timer.getElapsed());

            // Broadcast sound effect based on result
            if (goalResult && goalResult.eliminated) {
              this.websocketManager.broadcastToRoom(this.roomId, MessageType.PLAY_SOUND, { sound: 'eliminated' });
            } else if (goalResult && goalResult.shieldUsed) {
              // Shield blocked the goal - different sound
              this.websocketManager.broadcastToRoom(this.roomId, MessageType.PLAY_SOUND, { sound: 'paddleHit' });
            } else {
              // Regular life lost
              this.websocketManager.broadcastToRoom(this.roomId, MessageType.PLAY_SOUND, { sound: 'lifeLost' });
            }

            // Reset ball after goal
            physicsEngine.resetBall(this.ball, aliveSides, this.ballSpeedMultiplier);
            this.ball.lastContactTime = currentTime;

            // Check if game should end
            if (rulesEngine.checkGameEnd(players)) {
              this.endGame();
            }
            break;
        }
      }

      // Check if ball is stuck (no contact for 7 seconds)
      if (rulesEngine.checkBallStuck(this.ball.lastContactTime, currentTime)) {
        physicsEngine.resetBall(this.ball, aliveSides, this.ballSpeedMultiplier);
        this.ball.lastContactTime = currentTime;
        this.ball.lastToucherId = null; // Reset ownership
      }
      
      // Power-up collision detection
      const collectedPowerUp = this.powerUpManager.checkCollision(this.ball);
      if (collectedPowerUp && this.ball.lastToucherId) {
        // Award power-up to the last player who touched the ball
        const result = rulesEngine.processPowerUpCollection(
          players,
          this.ball.lastToucherId,
          collectedPowerUp.type,
          currentTime
        );
        
        if (result) {
          console.log(`[GameState] ${result.playerName} collected ${collectedPowerUp.type}`);
          
          // Apply global Slow Ball effect to the ball
          if (result.effect && result.effect.isGlobal && result.effect.type === 'slow_ball') {
            this.activeSlowBallEffect = {
              endTime: result.effect.endTime,
              multiplier: result.effect.multiplier
            };
            console.log(`[GameState] Slow Ball effect applied to ball (${result.effect.multiplier}x speed)`);
          }
          
          // Broadcast power-up collection sound
          this.websocketManager.broadcastToRoom(this.roomId, MessageType.PLAY_SOUND, { sound: 'powerUpCollected' });
        }
      }
    }
    
    // Update power-up spawning
    this.powerUpManager.update(currentTime);

    // Check time limit (if set)
    if (this.timeLimit > 0 && this.timer.getElapsed() >= this.timeLimit) {
      console.log('[GameState] Time limit reached!');
      this.endGameByTimeLimit();
    }
  }

  /**
   * Update paddle positions based on player input (with dash support)
   */
  updatePaddles(currentTime) {
    for (const [side, paddle] of this.paddles.entries()) {
      const player = this.playerManager.getPlayerBySide(side);
      if (!player) continue;

      const input = this.playerInputs.get(player.id);
      if (!input) continue;

      // Get paddle speed (normal or 2x if dashing)
      const speed = rulesEngine.getPaddleSpeed(player);

      // Update paddle velocity based on input
      switch (side) {
        case PlayerSide.LEFT:
        case PlayerSide.RIGHT:
          // Vertical movement
          if (input === InputAction.MOVE_UP) {
            paddle.velocityY = -speed;
          } else if (input === InputAction.MOVE_DOWN) {
            paddle.velocityY = speed;
          } else if (input === InputAction.STOP) {
            paddle.velocityY = 0;
          } else if (input === InputAction.DASH) {
            // Activate dash
            rulesEngine.processDashActivation(player, currentTime);
          }
          break;

        case PlayerSide.TOP:
        case PlayerSide.BOTTOM:
          // Horizontal movement
          if (input === InputAction.MOVE_LEFT) {
            paddle.velocityX = -speed;
          } else if (input === InputAction.MOVE_RIGHT) {
            paddle.velocityX = speed;
          } else if (input === InputAction.STOP) {
            paddle.velocityX = 0;
          } else if (input === InputAction.DASH) {
            // Activate dash
            rulesEngine.processDashActivation(player, currentTime);
          }
          break;
      }

      // Update position
      paddle.x += paddle.velocityX;
      paddle.y += paddle.velocityY;

      // Keep paddle in bounds
      physicsEngine.constrainPaddle(paddle, side);
    }
  }



  /**
   * Handle player input
   */
  handlePlayerInput(playerId, action, timestamp) {
    // Map string actions to InputAction enums
    const { InputAction } = require('../../shared/enums');
    const actionMap = {
      'move_up': InputAction.MOVE_UP,
      'move_down': InputAction.MOVE_DOWN,
      'move_left': InputAction.MOVE_LEFT,
      'move_right': InputAction.MOVE_RIGHT,
      'stop': InputAction.STOP,
      'dash': InputAction.DASH
    };

    const mappedAction = actionMap[action] || action;
    this.playerInputs.set(playerId, mappedAction);
  }

  /**
   * Broadcast game state to all clients
   */
  broadcast() {
    const state = this.getState();
    // Log every 60 ticks (once per second at 60 Hz)
    if (!this.broadcastCount) this.broadcastCount = 0;
    this.broadcastCount++;
    if (this.broadcastCount % 60 === 0) {
      console.log(`[GameState] Tick ${this.broadcastCount} - Ball: (${state.ball.x.toFixed(1)}, ${state.ball.y.toFixed(1)}) Paddles: [${Object.keys(state.paddles).join(', ')}]`);
    }
    this.websocketManager.broadcastToRoom(this.roomId, MessageType.GAME_STATE, state);
  }

  /**
   * End the game and determine winner
   */
  endGame() {
    const players = this.playerManager.getAllPlayers();
    // Get time BEFORE it could be reset by sessionState.stop()
    const gameDuration = this.timer.getElapsed();
    const winnerData = rulesEngine.determineWinner(players, gameDuration);

    console.log('[GameState] Game ended. Winner:', winnerData.winner ? winnerData.winner.playerName : 'None');

    // Call session state to properly end the game and handle reset
    // Pass winner ID to sessionState which will stop the loop, broadcast, and reset
    const winnerId = winnerData.winner ? winnerData.winner.playerId : null;
    this.sessionState.endGame(winnerId);
  }

  /**
   * End the game when time limit is reached
   * Winner is player with highest score (or most lives if tied)
   */
  endGameByTimeLimit() {
    this.stop();

    const players = this.playerManager.getAllPlayers();
    const gameDuration = this.timer.getElapsed();

    // Sort players by score (descending), then by lives if tied
    const sortedPlayers = [...players].sort((a, b) => {
      if (b.score !== a.score) {
        return b.score - a.score;
      }
      return b.lives - a.lives;
    });

    const winner = sortedPlayers[0];

    console.log('[GameState] Game ended by time limit. Winner:', winner ? winner.name : 'None');

    // Broadcast game end with time limit info
    this.websocketManager.broadcastToRoom(this.roomId, MessageType.GAME_ENDED, {
      reason: 'time_limit',
      winner: winner ? {
        id: winner.id,
        username: winner.name,
        score: winner.score,
        lives: winner.lives,
        survivalTime: gameDuration
      } : null,
      finalScores: players.map(p => ({
        id: p.id,
        username: p.name,
        score: p.score,
        lives: p.lives,
        survivalTime: p.survivalTime || gameDuration
      }))
    });
  }

  /**
   * Get current game state snapshot
   */
  getState() {
    const paddlesObj = {};
    // Only include paddles of non-eliminated players
    for (const [side, paddle] of this.paddles.entries()) {
      const player = this.playerManager.getPlayerBySide(side);
      if (player && !player.eliminated) {
        paddlesObj[side] = { ...paddle };
      }
    }

    // Get shield status for each side
    const shields = {};
    const players = this.playerManager.getAllPlayers();
    for (const player of players) {
      if (player.side && player.hasShield) {
        shields[player.side] = true;
      }
    }

    return {
      timestamp: Date.now(),
      ball: { ...this.ball },
      paddles: paddlesObj,
      scores: this.playerManager.getScores(),
      lives: this.playerManager.getLives(),
      timer: this.timer.getElapsed(),
      shields: shields,
      powerUps: this.powerUpManager.powerUps.map(p => ({
        id: p.id,
        x: p.x,
        y: p.y,
        type: p.type
      }))
    };
  }
}

module.exports = GameState;

