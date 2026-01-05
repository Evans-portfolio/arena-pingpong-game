/**
 * Physics Engine
 * Handles ball movement, collisions, and physics calculations
 */

const config = require('../../shared/config');
const { PlayerSide } = require('../../shared/enums');

class PhysicsEngine {
  /**
   * Update ball position based on velocity
   * @param {Object} ball - Ball state { x, y, velocityX, velocityY, speed, size }
   * @param {Number} deltaTime - Time since last update (should be 1/60 for 60 FPS)
   */
  updateBallPosition(ball, deltaTime = 1) {
    ball.x += ball.velocityX * deltaTime;
    ball.y += ball.velocityY * deltaTime;
  }

  /**
   * Check and handle all collisions for the ball
   * Returns collision information for scoring and effects
   * @param {Object} ball - Ball state
   * @param {Map} paddles - Map of side -> paddle state
   * @param {Set} aliveSides - Set of sides with active players
   * @param {Array} players - Array of player objects (for shield checking)
   * @returns {Object} { type: 'paddle'|'wall'|'goal'|'corner'|null, side: string, playerId: string }
   */
  checkCollisions(ball, paddles, aliveSides, players = []) {
    const ballRadius = ball.size / 2;

    // Priority 1: Check paddle collisions (higher priority than walls)
    for (const [side, paddle] of paddles.entries()) {
      if (!aliveSides.has(side)) continue; // Skip eliminated players

      const collision = this.checkPaddleCollision(ball, paddle, side);
      if (collision.hit) {
        this.handlePaddleCollision(ball, paddle, side);
        return { type: 'paddle', side, playerId: paddle.playerId };
      }
    }

    // Priority 2: Check wall collisions (empty sides, eliminated players, or shielded players)
    const wallCollision = this.checkWallCollisions(ball, paddles, aliveSides, players);
    if (wallCollision.hit) {
      this.handleWallCollision(ball, wallCollision.side);
      return { type: 'wall', side: wallCollision.side, shieldUsed: wallCollision.shieldUsed };
    }

    // Priority 3: Check goal zones (ball passed through player's zone)
    const goalCollision = this.checkGoalCollisions(ball, aliveSides);
    if (goalCollision.scored) {
      return { type: 'goal', side: goalCollision.side, playerId: goalCollision.playerId };
    }

    return { type: null };
  }

  /**
   * Check if ball collides with a paddle
   * Uses AABB (Axis-Aligned Bounding Box) collision detection
   */
  checkPaddleCollision(ball, paddle, side) {
    const ballRadius = ball.size / 2;
    const ballCenterX = ball.x;
    const ballCenterY = ball.y;

    // Paddle bounds (width/height are already correct for each orientation)
    const paddleLeft = paddle.x;
    const paddleRight = paddle.x + paddle.width;
    const paddleTop = paddle.y;
    const paddleBottom = paddle.y + paddle.height;

    // Find closest point on paddle to ball center
    const closestX = Math.max(paddleLeft, Math.min(ballCenterX, paddleRight));
    const closestY = Math.max(paddleTop, Math.min(ballCenterY, paddleBottom));

    // Calculate distance from ball center to closest point
    const distanceX = ballCenterX - closestX;
    const distanceY = ballCenterY - closestY;
    const distanceSquared = distanceX * distanceX + distanceY * distanceY;

    // Collision if distance <= ball radius
    return {
      hit: distanceSquared <= ballRadius * ballRadius,
      hitPosition: closestY // Used for angle calculation
    };
  }

  /**
   * Handle paddle collision - reflect ball and increase speed
   */
  handlePaddleCollision(ball, paddle, side) {
    // Calculate reflection angle based on hit position
    let hitPosition;

    if (side === PlayerSide.LEFT || side === PlayerSide.RIGHT) {
      // Vertical paddle: use Y position
      hitPosition = (ball.y - paddle.y) / paddle.height; // 0 to 1
    } else {
      // Horizontal paddle: use X position
      hitPosition = (ball.x - paddle.x) / paddle.width; // 0 to 1
    }

    // Map hit position to angle deviation (-0.5 to +0.5)
    const deviation = (hitPosition - 0.5) * 1.2; // Multiply for stronger angle variation

    // Reflect velocity based on side
    if (side === PlayerSide.LEFT) {
      ball.velocityX = Math.abs(ball.velocityX); // Ensure ball goes right
      ball.velocityY += deviation * ball.speed; // Add angle deviation
    } else if (side === PlayerSide.RIGHT) {
      ball.velocityX = -Math.abs(ball.velocityX); // Ensure ball goes left
      ball.velocityY += deviation * ball.speed;
    } else if (side === PlayerSide.TOP) {
      ball.velocityY = Math.abs(ball.velocityY); // Ensure ball goes down
      ball.velocityX += deviation * ball.speed;
    } else if (side === PlayerSide.BOTTOM) {
      ball.velocityY = -Math.abs(ball.velocityY); // Ensure ball goes up
      ball.velocityX += deviation * ball.speed;
    }

    // Normalize and apply speed increase (2% per hit)
    const currentMagnitude = Math.sqrt(
      ball.velocityX * ball.velocityX + ball.velocityY * ball.velocityY
    );
    
    // Increase speed by 2%
    ball.speed = Math.min(
      ball.speed * config.BALL_SPEED_INCREASE_PER_HIT,
      config.BALL_MAX_SPEED
    );

    // Reapply speed to velocity vector
    const normalizedVX = ball.velocityX / currentMagnitude;
    const normalizedVY = ball.velocityY / currentMagnitude;
    ball.velocityX = normalizedVX * ball.speed;
    ball.velocityY = normalizedVY * ball.speed;

    // Move ball slightly away from paddle to prevent multiple collisions
    const pushDistance = ball.size / 2 + 2;
    if (side === PlayerSide.LEFT) ball.x = paddle.x + paddle.width + pushDistance;
    if (side === PlayerSide.RIGHT) ball.x = paddle.x - pushDistance;
    if (side === PlayerSide.TOP) ball.y = paddle.y + paddle.height + pushDistance;
    if (side === PlayerSide.BOTTOM) ball.y = paddle.y - pushDistance;
  }

  /**
   * Check collisions with arena walls (sides without active paddles or with shielded players)
   * @param {Array} players - Array of player objects for shield checking
   */
  checkWallCollisions(ball, paddles, aliveSides, players = []) {
    const ballRadius = ball.size / 2;

    // Check each wall
    const walls = [
      { side: PlayerSide.LEFT, x: 0 },
      { side: PlayerSide.RIGHT, x: config.ARENA_WIDTH },
      { side: PlayerSide.TOP, y: 0 },
      { side: PlayerSide.BOTTOM, y: config.ARENA_HEIGHT }
    ];

    for (const wall of walls) {
      // Check if this side has a shield - treat as wall even if player is alive
      const player = players.find(p => p.side === wall.side);
      const hasShield = player && player.hasShield;
      
      // Skip if this side has an active paddle WITHOUT shield
      if (aliveSides.has(wall.side) && !hasShield) continue;

      // Check collision with wall
      if (wall.side === PlayerSide.LEFT && ball.x - ballRadius <= wall.x) {
        return { hit: true, side: wall.side, shieldUsed: hasShield };
      }
      if (wall.side === PlayerSide.RIGHT && ball.x + ballRadius >= wall.x) {
        return { hit: true, side: wall.side, shieldUsed: hasShield };
      }
      if (wall.side === PlayerSide.TOP && ball.y - ballRadius <= wall.y) {
        return { hit: true, side: wall.side, shieldUsed: hasShield };
      }
      if (wall.side === PlayerSide.BOTTOM && ball.y + ballRadius >= wall.y) {
        return { hit: true, side: wall.side, shieldUsed: hasShield };
      }
    }

    return { hit: false };
  }

  /**
   * Handle wall collision - perfect reflection
   */
  handleWallCollision(ball, side) {
    const ballRadius = ball.size / 2;

    if (side === PlayerSide.LEFT || side === PlayerSide.RIGHT) {
      // Reflect X velocity
      ball.velocityX *= -1;
      
      // Correct position to prevent sticking
      if (side === PlayerSide.LEFT) {
        ball.x = ballRadius + 1;
      } else {
        ball.x = config.ARENA_WIDTH - ballRadius - 1;
      }
    } else {
      // Reflect Y velocity
      ball.velocityY *= -1;
      
      // Correct position to prevent sticking
      if (side === PlayerSide.TOP) {
        ball.y = ballRadius + 1;
      } else {
        ball.y = config.ARENA_HEIGHT - ballRadius - 1;
      }
    }

    // No speed change for wall bounces (only paddle hits increase speed)
  }

  /**
   * Check if ball entered a goal zone (passed through player's area)
   */
  checkGoalCollisions(ball, aliveSides) {
    const ballRadius = ball.size / 2;
    const goalDepth = 20; // How far past the paddle zone counts as a goal

    // Check each side with active player
    if (aliveSides.has(PlayerSide.LEFT) && ball.x - ballRadius < -goalDepth) {
      return { scored: true, side: PlayerSide.LEFT };
    }
    if (aliveSides.has(PlayerSide.RIGHT) && ball.x + ballRadius > config.ARENA_WIDTH + goalDepth) {
      return { scored: true, side: PlayerSide.RIGHT };
    }
    if (aliveSides.has(PlayerSide.TOP) && ball.y - ballRadius < -goalDepth) {
      return { scored: true, side: PlayerSide.TOP };
    }
    if (aliveSides.has(PlayerSide.BOTTOM) && ball.y + ballRadius > config.ARENA_HEIGHT + goalDepth) {
      return { scored: true, side: PlayerSide.BOTTOM };
    }

    return { scored: false };
  }

  /**
   * Calculate initial ball angle towards active players (not corners)
   * @param {Set} aliveSides - Set of sides with active players
   * @returns {Number} Angle in radians
   */
  calculateSpawnAngle(aliveSides) {
    const activeSides = Array.from(aliveSides);
    if (activeSides.length === 0) return 0;

    // Pick random active side
    const targetSide = activeSides[Math.floor(Math.random() * activeSides.length)];

    // Base angle towards that side
    let baseAngle;
    switch (targetSide) {
      case PlayerSide.LEFT:
        baseAngle = Math.PI; // 180 degrees
        break;
      case PlayerSide.RIGHT:
        baseAngle = 0; // 0 degrees
        break;
      case PlayerSide.TOP:
        baseAngle = Math.PI * 1.5; // 270 degrees
        break;
      case PlayerSide.BOTTOM:
        baseAngle = Math.PI * 0.5; // 90 degrees
        break;
      default:
        baseAngle = 0;
    }

    // Add random deviation (±10 degrees = ±0.174 radians)
    const deviation = (Math.random() - 0.5) * 0.35; // ±0.175 radians ≈ ±10°
    return baseAngle + deviation;
  }

  /**
   * Reset ball to center with new velocity towards active players
   * @param {Object} ball - Ball state to reset
   * @param {Set} aliveSides - Set of sides with active players
   * @param {Number} speedMultiplier - Speed multiplier to apply (default 1.0)
   */
  resetBall(ball, aliveSides, speedMultiplier = 1.0) {
    // Center position
    ball.x = config.ARENA_WIDTH / 2;
    ball.y = config.ARENA_HEIGHT / 2;

    // Reset speed to initial with multiplier
    ball.speed = config.BALL_INITIAL_SPEED * speedMultiplier;

    // Calculate angle towards active players
    const angle = this.calculateSpawnAngle(aliveSides);

    // Set velocity
    ball.velocityX = Math.cos(angle) * ball.speed;
    ball.velocityY = Math.sin(angle) * ball.speed;
    
    // Reset ownership tracking
    ball.lastToucherId = null;
  }

  /**
   * Check if paddle movement is valid (within bounds)
   * @param {Object} paddle - Paddle state
   * @param {String} side - Player side
   * @returns {Boolean} True if movement is valid
   */
  validatePaddleMovement(paddle, side) {
    const margin = config.PADDLE_EDGE_MARGIN;

    if (side === PlayerSide.LEFT || side === PlayerSide.RIGHT) {
      // Vertical paddle: check Y bounds
      return paddle.y >= margin && 
             paddle.y + paddle.height <= config.ARENA_HEIGHT - margin;
    } else {
      // Horizontal paddle: check X bounds
      return paddle.x >= margin && 
             paddle.x + paddle.height <= config.ARENA_WIDTH - margin;
    }
  }

  /**
   * Constrain paddle position to valid bounds
   * @param {Object} paddle - Paddle state to constrain
   * @param {String} side - Player side
   */
  constrainPaddle(paddle, side) {
    const margin = config.PADDLE_EDGE_MARGIN;

    if (side === PlayerSide.LEFT || side === PlayerSide.RIGHT) {
      // Vertical paddle: constrain Y
      paddle.y = Math.max(margin, Math.min(
        paddle.y,
        config.ARENA_HEIGHT - paddle.height - margin
      ));
    } else {
      // Horizontal paddle: constrain X
      paddle.x = Math.max(margin, Math.min(
        paddle.x,
        config.ARENA_WIDTH - paddle.width - margin
      ));
    }
  }
}

module.exports = new PhysicsEngine();
