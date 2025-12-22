/**
 * Power-Up Manager
 * Handles power-up spawning, collection, and lifecycle
 */

const config = require('../../shared/config');
const { PowerUpType } = require('../../shared/enums');
const { v4: uuidv4 } = require('uuid');

class PowerUpManager {
  constructor() {
    this.powerUps = []; // Active power-ups on field: { id, x, y, type, spawnTime }
    this.nextSpawnTime = 0;
  }

  /**
   * Initialize power-up system
   */
  initialize() {
    this.powerUps = [];
    this.scheduleNextSpawn();
  }

  /**
   * Schedule next power-up spawn
   */
  scheduleNextSpawn() {
    const min = config.POWERUP_SPAWN_MIN_INTERVAL;
    const max = config.POWERUP_SPAWN_MAX_INTERVAL;
    const interval = Math.floor(Math.random() * (max - min + 1)) + min;
    this.nextSpawnTime = Date.now() + interval;
  }

  /**
   * Update power-up system
   * @param {Number} currentTime - Current timestamp
   */
  update(currentTime) {
    // Check if we should spawn a new power-up
    if (currentTime >= this.nextSpawnTime && 
        this.powerUps.length < config.POWERUP_MAX_ACTIVE) {
      this.spawnPowerUp();
      this.scheduleNextSpawn();
    }
  }

  /**
   * Spawn a new power-up at random position
   */
  spawnPowerUp() {
    const margin = config.POWERUP_MARGIN;
    const x = margin + Math.random() * (config.ARENA_WIDTH - margin * 2);
    const y = margin + Math.random() * (config.ARENA_HEIGHT - margin * 2);
    
    const powerUp = {
      id: uuidv4(),
      x,
      y,
      type: this.getRandomPowerUpType(),
      spawnTime: Date.now()
    };

    this.powerUps.push(powerUp);
    console.log(`[PowerUpManager] Spawned ${powerUp.type} at (${Math.round(x)}, ${Math.round(y)})`);
    
    return powerUp;
  }

  /**
   * Get random power-up type
   * @returns {String} PowerUpType
   */
  getRandomPowerUpType() {
    const types = Object.values(PowerUpType);
    return types[Math.floor(Math.random() * types.length)];
  }

  /**
   * Check collision between ball and power-ups
   * @param {Object} ball - Ball object with x, y, size
   * @returns {Object|null} Collected power-up or null
   */
  checkCollision(ball) {
    for (let i = 0; i < this.powerUps.length; i++) {
      const powerUp = this.powerUps[i];
      
      // Calculate distance between ball and power-up centers
      const dx = ball.x - powerUp.x;
      const dy = ball.y - powerUp.y;
      const distance = Math.sqrt(dx * dx + dy * dy);
      
      // Check collision (ball radius + power-up radius)
      const collisionDistance = ball.size / 2 + config.POWERUP_SIZE / 2;
      
      if (distance < collisionDistance) {
        // Remove power-up from field
        this.powerUps.splice(i, 1);
        console.log(`[PowerUpManager] Power-up collected: ${powerUp.type}`);
        return powerUp;
      }
    }
    
    return null;
  }

  /**
   * Remove a specific power-up by ID
   * @param {String} powerUpId - Power-up ID to remove
   */
  removePowerUp(powerUpId) {
    const index = this.powerUps.findIndex(p => p.id === powerUpId);
    if (index !== -1) {
      this.powerUps.splice(index, 1);
    }
  }

  /**
   * Get all active power-ups
   * @returns {Array} Array of power-up objects
   */
  getActivePowerUps() {
    return this.powerUps.map(p => ({ ...p }));
  }

  /**
   * Clear all power-ups
   */
  clear() {
    this.powerUps = [];
    this.nextSpawnTime = 0;
  }
}

module.exports = new PowerUpManager();
