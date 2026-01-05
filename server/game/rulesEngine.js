/**
 * Rules Engine
 * Handles game rules: scoring, lives, elimination, winner determination

 */

const config = require('../../shared/config');
const { PowerUpType } = require('../../shared/enums');

class RulesEngine {
  /**
   * Process goal - player loses life
   * @param {Map} players - Map of playerId -> player data
   * @param {String} side - Side that was scored on
   * @param {Number} gameTime - Current game time in ms
   * @returns {Object} { playerId, playerName, livesRemaining, eliminated }
   */
  processGoal(players, side, gameTime) {
    // Find player on this side
    const player = Array.from(players.values()).find(p => p.side === side);
    
    if (!player) {
      console.warn(`[RulesEngine] No player found on side ${side}`);
      return null;
    }

    // Check if player has shield (blocks goal)
    if (this.hasShield(player)) {
      this.useShield(player);
      return {
        playerId: player.id,
        playerName: player.name,
        livesRemaining: player.lives,
        eliminated: false,
        shieldUsed: true
      };
    }

    // Decrease lives
    player.lives = Math.max(0, player.lives - 1);
    
    console.log(`[RulesEngine] Goal scored on ${player.name} (${side}). Lives: ${player.lives}`);

    // Check if player is eliminated
    const eliminated = player.lives === 0;
    if (eliminated) {
      player.eliminated = true;
      player.survivalTime = gameTime; // Record time of elimination
      console.log(`[RulesEngine] ${player.name} eliminated at ${gameTime}ms`);
    }

    return {
      playerId: player.id,
      playerName: player.name,
      livesRemaining: player.lives,
      eliminated,
      shieldUsed: false
    };
  }

  /**
   * Process paddle hit - player gains points
   * @param {Map} players - Map of playerId -> player data
   * @param {String} side - Side that hit the ball
   * @returns {Object} { playerId, playerName, points, newScore }
   */
  processPaddleHit(players, side) {
    const player = Array.from(players.values()).find(p => p.side === side);
    
    if (!player) return null;

    // Award points for paddle hit
    const pointsGained = config.POINTS_PER_PADDLE_HIT;
    player.score += pointsGained;

    console.log(`[RulesEngine] ${player.name} hit ball. +${pointsGained} points. Total: ${player.score}`);

    return {
      playerId: player.id,
      playerName: player.name,
      points: pointsGained,
      newScore: player.score
    };
  }

  /**
   * Process power-up collection
   * @param {Array} players - Array of player data
   * @param {String} playerId - Player who collected power-up
   * @param {String} powerUpType - Type of power-up collected
   * @param {Number} currentTime - Current timestamp
   * @returns {Object} { playerId, playerName, points, newScore, effect }
   */
  processPowerUpCollection(players, playerId, powerUpType, currentTime) {
    const player = players.find(p => p.id === playerId);
    
    if (!player) return null;

    // Award points for power-up collection
    const pointsGained = config.POINTS_PER_POWERUP;
    player.score += pointsGained;

    // Apply power-up effect
    const effect = this.applyPowerUpEffect(player, powerUpType, currentTime);

    console.log(`[RulesEngine] ${player.name} collected ${powerUpType}. +${pointsGained} points. Total: ${player.score}`);

    return {
      playerId: player.id,
      playerName: player.name,
      points: pointsGained,
      newScore: player.score,
      effect
    };
  }

  /**
   * Apply power-up effect to player
   * @param {Object} player - Player object
   * @param {String} powerUpType - Type of power-up
   * @param {Number} currentTime - Current timestamp
   * @returns {Object} Effect details { type, duration, endTime }
   */
  applyPowerUpEffect(player, powerUpType, currentTime) {
    // Initialize activePowerUps array if not exists
    if (!player.activePowerUps) {
      player.activePowerUps = [];
    }

    let effect = null;

    switch (powerUpType) {
      case PowerUpType.SPEED_BOOST:
        effect = {
          type: PowerUpType.SPEED_BOOST,
          duration: config.POWERUP_SPEED_BOOST_DURATION,
          endTime: currentTime + config.POWERUP_SPEED_BOOST_DURATION,
          multiplier: config.POWERUP_SPEED_BOOST_MULTIPLIER
        };
        player.activePowerUps.push(effect);
        console.log(`[RulesEngine] ${player.name} activated Speed Boost for ${config.POWERUP_SPEED_BOOST_DURATION / 1000}s`);
        break;

      case PowerUpType.ENLARGE_PADDLE:
        effect = {
          type: PowerUpType.ENLARGE_PADDLE,
          duration: config.POWERUP_ENLARGE_DURATION,
          endTime: currentTime + config.POWERUP_ENLARGE_DURATION,
          multiplier: config.POWERUP_ENLARGE_MULTIPLIER
        };
        player.activePowerUps.push(effect);
        console.log(`[RulesEngine] ${player.name} activated Enlarge Paddle for ${config.POWERUP_ENLARGE_DURATION / 1000}s`);
        break;

      case PowerUpType.SHIELD:
        player.hasShield = true;
        effect = {
          type: PowerUpType.SHIELD,
          duration: 0, // One-time use
          endTime: null
        };
        console.log(`[RulesEngine] ${player.name} activated Shield (blocks next goal)`);
        break;

      case PowerUpType.SLOW_BALL:
        // Slow Ball is a GLOBAL effect - stored in result for gameState to apply to ball
        effect = {
          type: PowerUpType.SLOW_BALL,
          duration: config.POWERUP_SLOW_BALL_DURATION,
          endTime: currentTime + config.POWERUP_SLOW_BALL_DURATION,
          multiplier: config.POWERUP_SLOW_BALL_MULTIPLIER,
          isGlobal: true // Flag to indicate this affects the ball, not the player
        };
        console.log(`[RulesEngine] ${player.name} activated Slow Ball for ${config.POWERUP_SLOW_BALL_DURATION / 1000}s (global effect)`);
        break;

      case PowerUpType.EXTRA_LIFE:
        if (player.lives < config.POWERUP_MAX_LIVES) {
          player.lives += 1;
          console.log(`[RulesEngine] ${player.name} gained Extra Life. Lives: ${player.lives}`);
        } else {
          console.log(`[RulesEngine] ${player.name} already at max lives (${config.POWERUP_MAX_LIVES})`);
        }
        effect = {
          type: PowerUpType.EXTRA_LIFE,
          duration: 0, // Instant
          endTime: null,
          livesGained: player.lives < config.POWERUP_MAX_LIVES ? 1 : 0
        };
        break;
    }

    return effect;
  }

  /**
   * Update active power-up effects (remove expired ones)
   * @param {Array} players - Array of player data
   * @param {Number} currentTime - Current timestamp
   */
  updatePowerUpEffects(players, currentTime) {
    for (const player of players) {
      if (!player.activePowerUps) continue;

      // Remove expired power-ups
      player.activePowerUps = player.activePowerUps.filter(effect => {
        if (effect.endTime && currentTime >= effect.endTime) {
          console.log(`[RulesEngine] ${player.name}'s ${effect.type} expired`);
          return false;
        }
        return true;
      });
    }
  }

  /**
   * Get paddle speed with active power-up modifiers
   * @param {Object} player - Player object
   * @returns {Number} Modified paddle speed
   */
  getPaddleSpeed(player) {
    let speed = config.PADDLE_SPEED;

    // Apply dash multiplier if active
    if (player.isDashing) {
      speed *= config.DASH_SPEED_MULTIPLIER;
    }

    // Apply speed boost power-up if active
    if (player.activePowerUps) {
      const speedBoost = player.activePowerUps.find(p => p.type === PowerUpType.SPEED_BOOST);
      if (speedBoost) {
        speed *= speedBoost.multiplier;
      }
    }

    return speed;
  }

  /**
   * Get paddle size multiplier from active power-ups
   * @param {Object} player - Player object
   * @returns {Number} Size multiplier (1.0 = normal, 1.4 = enlarged)
   */
  getPaddleSizeMultiplier(player) {
    if (!player.activePowerUps) return 1.0;

    const enlargeEffect = player.activePowerUps.find(p => p.type === PowerUpType.ENLARGE_PADDLE);
    return enlargeEffect ? enlargeEffect.multiplier : 1.0;
  }

  /**
   * Get ball speed multiplier from active slow ball power-ups
   * @param {Map} players - Map of playerId -> player data
   * @returns {Number} Speed multiplier (1.0 = normal, 0.7 = slowed)
   */
  getBallSpeedMultiplier(players) {
    // Check if any player has slow ball active
    for (const player of players.values()) {
      if (!player.activePowerUps) continue;

      const slowBall = player.activePowerUps.find(p => p.type === PowerUpType.SLOW_BALL);
      if (slowBall) {
        return slowBall.multiplier;
      }
    }

    return 1.0; // No slow ball active
  }

  /**
   * Check if player has shield active
   * @param {Object} player - Player object
   * @returns {Boolean} True if shield is active
   */
  hasShield(player) {
    return player.hasShield === true;
  }

  /**
   * Use shield (blocks goal, removes shield)
   * @param {Object} player - Player object
   */
  useShield(player) {
    if (player.hasShield) {
      player.hasShield = false;
      console.log(`[RulesEngine] ${player.name}'s shield blocked a goal`);
      return true;
    }
    return false;
  }

  /**
   * Check if game should end
   * @param {Map} players - Map of playerId -> player data
   * @returns {Boolean} True if game is over
   */
  checkGameEnd(players) {
    const allPlayers = Array.from(players.values());
    const alivePlayers = allPlayers.filter(p => !p.eliminated);

    // Game ends when:
    // - Solo mode: player is eliminated (0 alive)
    // - Multiplayer: only 1 player remains
    if (allPlayers.length === 1) {
      return alivePlayers.length === 0;
    } else {
      return alivePlayers.length <= 1;
    }
  }

  /**
   * Determine winner and compile final statistics
   * @param {Array} players - Array of player data
   * @param {Number} gameDuration - Total game duration in ms
   * @returns {Object} { winner, stats, eliminationOrder }
   */
  determineWinner(players, gameDuration) {
    const allPlayers = Array.isArray(players) ? players : Array.from(players.values());
    
    console.log('[RulesEngine] determineWinner - gameDuration:', gameDuration, 'ms');
    allPlayers.forEach(p => {
      console.log(`[RulesEngine] Player ${p.name}: eliminated=${p.eliminated}, survivalTime=${p.survivalTime}`);
    });
    
    // Find alive players (should be 0 or 1)
    const alivePlayers = allPlayers.filter(p => !p.eliminated);
    
    let winner = null;

    if (alivePlayers.length === 1) {
      // Single survivor
      winner = alivePlayers[0];
      winner.survivalTime = gameDuration; // Winner survived the entire game
      
      // Award bonus points for remaining lives
      const remainingLives = winner.lives || 0;
      const lifeBonus = remainingLives * config.POINTS_PER_REMAINING_LIFE;
      if (lifeBonus > 0) {
        winner.score += lifeBonus;
        console.log(`[RulesEngine] Winner ${winner.name} bonus: +${lifeBonus} points for ${remainingLives} remaining lives. Total: ${winner.score}`);
      }
    } else if (alivePlayers.length === 0) {
      // All eliminated simultaneously (rare) - highest score wins
      winner = this.getTiebreaker(allPlayers);
    } else {
      // Multiple survivors (very rare) - highest score wins
      winner = this.getTiebreaker(alivePlayers);
    }

    // Compile statistics
    const stats = allPlayers.map(player => ({
      playerId: player.id,
      playerName: player.name || player.username,
      score: player.score || 0,
      survivalTime: player.survivalTime || gameDuration,
      eliminated: player.eliminated || false,
      isWinner: player.id === winner.id
    }));

    console.log('[RulesEngine] Final stats:', stats);

    // Sort by elimination order (earliest eliminated first)
    const eliminationOrder = stats
      .filter(s => s.eliminated)
      .sort((a, b) => a.survivalTime - b.survivalTime)
      .map((s, index) => ({
        ...s,
        eliminationPlace: index + 1 // 1st out, 2nd out, etc.
      }));

    console.log(`[RulesEngine] Winner: ${winner.name}`);
    console.log(`[RulesEngine] Final scores:`, stats.map(s => `${s.playerName}: ${s.score}`));

    return {
      winner: {
        playerId: winner.id,
        playerName: winner.name,
        score: winner.score,
        survivalTime: winner.survivalTime || gameDuration
      },
      stats,
      eliminationOrder,
      gameDuration
    };
  }

  /**
   * Tiebreaker for simultaneous eliminations or multiple survivors
   * Priority: 1) Highest score, 2) Longest survival time, 3) Random
   * @param {Array} players - Array of player objects
   * @returns {Object} Winning player
   */
  getTiebreaker(players) {
    if (players.length === 0) return null;
    if (players.length === 1) return players[0];

    // Sort by score (descending), then survival time (descending)
    const sorted = [...players].sort((a, b) => {
      if (a.score !== b.score) {
        return b.score - a.score; // Higher score wins
      }
      const aTime = a.survivalTime || 0;
      const bTime = b.survivalTime || 0;
      if (aTime !== bTime) {
        return bTime - aTime; // Longer survival wins
      }
      return Math.random() - 0.5; // Random if still tied
    });

    return sorted[0];
  }

  /**
   * Process dash activation - check cooldown
   * @param {Object} player - Player object with dashCooldownUntil property
   * @param {Number} currentTime - Current game time in ms
   * @returns {Object} { allowed, cooldownRemaining }
   */
  processDashActivation(player, currentTime) {
    const cooldownUntil = player.dashCooldownUntil || 0;
    
    if (currentTime < cooldownUntil) {
      // Still on cooldown
      const cooldownRemaining = cooldownUntil - currentTime;
      return { allowed: false, cooldownRemaining };
    }

    // Dash allowed - set new cooldown
    player.isDashing = true;
    player.dashStartTime = currentTime;
    player.dashCooldownUntil = currentTime + config.DASH_DURATION + config.DASH_COOLDOWN;

    console.log(`[RulesEngine] ${player.name} activated dash`);

    return { allowed: true, cooldownRemaining: 0 };
  }

  /**
   * Update dash status - check if dash duration expired
   * @param {Object} player - Player object
   * @param {Number} currentTime - Current game time in ms
   */
  updateDashStatus(player, currentTime) {
    if (!player.isDashing) return;

    const dashEndTime = player.dashStartTime + config.DASH_DURATION;
    
    if (currentTime >= dashEndTime) {
      player.isDashing = false;
      console.log(`[RulesEngine] ${player.name} dash ended`);
    }
  }

  /**
   * Get current paddle speed (normal or dashing)
   * @param {Object} player - Player object
   * @returns {Number} Current paddle speed
   */
  getPaddleSpeed(player) {
    if (player.isDashing) {
      return config.PADDLE_SPEED * config.DASH_SPEED_MULTIPLIER;
    }
    return config.PADDLE_SPEED;
  }

  /**
   * Check if ball has been stuck (no contact timeout)
   * @param {Number} lastContactTime - Timestamp of last ball contact (ms)
   * @param {Number} currentTime - Current time (ms)
   * @returns {Boolean} True if ball should respawn
   */
  checkBallStuck(lastContactTime, currentTime) {
    const timeSinceContact = currentTime - lastContactTime;
    return timeSinceContact >= config.BALL_RESPAWN_TIMEOUT;
  }

  /**
   * Get set of sides with alive players
   * @param {Map} players - Map of playerId -> player data
   * @returns {Set} Set of sides with non-eliminated players
   */
  getAliveSides(players) {
    const aliveSides = new Set();
    
    for (const player of players.values()) {
      if (!player.eliminated && player.side) {
        aliveSides.add(player.side);
      }
    }

    return aliveSides;
  }

  /**
   * Initialize player game state
   * @param {Object} player - Player object to initialize
   */
  initializePlayer(player) {
    player.score = 0;
    player.lives = config.INITIAL_LIVES;
    player.eliminated = false;
    player.survivalTime = null;
    player.isDashing = false;
    player.dashStartTime = 0;
    player.dashCooldownUntil = 0;
    player.activePowerUps = [];
    player.hasShield = false;
  }
}

module.exports = new RulesEngine();
