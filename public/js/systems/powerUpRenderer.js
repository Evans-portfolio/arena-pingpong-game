/**
 * Power-Up Renderer
 * Handles visual rendering of power-ups on the arena
 */

class PowerUpRenderer {
  constructor() {
    this.powerUpElements = new Map(); // id -> DOM element
    this.arenaElement = null;
  }

  /**
   * Initialize renderer with arena element
   */
  initialize(arenaElement) {
    this.arenaElement = arenaElement;
    console.log('[PowerUpRenderer] Initialized');
  }

  /**
   * Update power-ups based on server state
   * @param {Array} powerUps - Array of { id, x, y, type }
   */
  update(powerUps) {
    if (!this.arenaElement) return;

    // Remove power-ups that no longer exist
    const currentIds = new Set(powerUps.map(p => p.id));
    for (const [id, element] of this.powerUpElements) {
      if (!currentIds.has(id)) {
        element.remove();
        this.powerUpElements.delete(id);
      }
    }

    // Add or update existing power-ups
    for (const powerUp of powerUps) {
      let element = this.powerUpElements.get(powerUp.id);
      
      if (!element) {
        // Create new power-up element
        element = this.createPowerUpElement(powerUp);
        this.arenaElement.appendChild(element);
        this.powerUpElements.set(powerUp.id, element);
        console.log(`[PowerUpRenderer] Created ${powerUp.type} at server coords (${powerUp.x}, ${powerUp.y})`);
      }

      // Update position - subtract half size to center (power-up is 20x20)
      const visualX = powerUp.x - 10;
      const visualY = powerUp.y - 10;
      // Use left/top instead of transform (animation uses transform for scale/rotate)
      element.style.left = `${visualX}px`;
      element.style.top = `${visualY}px`;
    }
  }

  /**
   * Create DOM element for power-up
   */
  createPowerUpElement(powerUp) {
    const el = document.createElement('div');
    el.className = `power-up power-up--${powerUp.type}`;
    el.innerHTML = this.getIconForType(powerUp.type);
    el.dataset.powerUpId = powerUp.id;
    return el;
  }

  /**
   * Get emoji icon for power-up type
   */
  getIconForType(type) {
    const icons = {
      speed_boost: '⚡',
      enlarge_paddle: '🔷',
      shield: '🛡️',
      slow_ball: '🐌',
      extra_life: '❤️'
    };
    return icons[type] || '⭐';
  }

  /**
   * Clear all power-ups
   */
  clear() {
    for (const element of this.powerUpElements.values()) {
      element.remove();
    }
    this.powerUpElements.clear();
  }
}

// Export singleton instance
const powerUpRenderer = new PowerUpRenderer();
export default powerUpRenderer;
