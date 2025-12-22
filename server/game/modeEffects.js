/**
 * Mode Effects
 * Applies game mode modifiers to ball and paddle sizes
 */

const config = require('../../shared/config');
const { GameMode } = require('../../shared/enums');

class ModeEffects {
  /**
   * Get modified ball size based on active modes
   * @param {Array} activeModes - Array of active game modes
   * @returns {Number} Ball size in pixels
   */
  getBallSize(activeModes) {
    if (!activeModes || activeModes.length === 0) {
      return config.BALL_SIZE; // Default size
    }

    // Check for ball size modes (mutually exclusive)
    if (activeModes.includes(GameMode.BALL_SIZE_SMALL)) {
      return config.BALL_SIZE_SMALL;
    }
    
    if (activeModes.includes(GameMode.BALL_SIZE_LARGE)) {
      return config.BALL_SIZE_LARGE;
    }

    return config.BALL_SIZE; // Default
  }

  /**
   * Get modified paddle dimensions based on active modes
   * @param {Array} activeModes - Array of active game modes
   * @returns {Object} { width, height } Paddle dimensions in pixels
   */
  getPaddleDimensions(activeModes) {
    if (!activeModes || activeModes.length === 0) {
      return {
        width: config.PADDLE_WIDTH,
        height: config.PADDLE_HEIGHT
      };
    }

    // Check for paddle size modes (mutually exclusive)
    if (activeModes.includes(GameMode.PADDLE_SIZE_SMALL)) {
      return {
        width: config.PADDLE_WIDTH_SMALL,
        height: config.PADDLE_HEIGHT_SMALL
      };
    }
    
    if (activeModes.includes(GameMode.PADDLE_SIZE_LARGE)) {
      return {
        width: config.PADDLE_WIDTH_LARGE,
        height: config.PADDLE_HEIGHT_LARGE
      };
    }

    return {
      width: config.PADDLE_WIDTH,
      height: config.PADDLE_HEIGHT
    };
  }

  /**
   * Check if speed increase mode is active
   * @param {Array} activeModes - Array of active game modes
   * @returns {Boolean} True if speed increase mode is active
   */
  isSpeedIncreaseActive(activeModes) {
    return activeModes && activeModes.includes(GameMode.SPEED_INCREASE);
  }

  /**
   * Apply speed increase over time (if mode active)
   * @param {Number} currentSpeed - Current ball speed
   * @param {Number} deltaTime - Time since last update (seconds)
   * @param {Array} activeModes - Array of active game modes
   * @returns {Number} New ball speed
   */
  applySpeedIncrease(currentSpeed, deltaTime, activeModes) {
    if (!this.isSpeedIncreaseActive(activeModes)) {
      return currentSpeed;
    }

    // Increase speed by increment per second
    const newSpeed = currentSpeed + (config.BALL_SPEED_INCREMENT * deltaTime);
    
    // Cap at maximum speed
    return Math.min(newSpeed, config.BALL_MAX_SPEED);
  }

  /**
   * Get all active modifiers as a summary
   * @param {Array} activeModes - Array of active game modes
   * @returns {Object} Summary of all active modifiers
   */
  getActiveModifiers(activeModes) {
    return {
      ballSize: this.getBallSize(activeModes),
      paddleDimensions: this.getPaddleDimensions(activeModes),
      speedIncrease: this.isSpeedIncreaseActive(activeModes),
      modes: activeModes || []
    };
  }
}

module.exports = new ModeEffects();
