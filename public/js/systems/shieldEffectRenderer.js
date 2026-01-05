/**
 * Shield Effect Renderer - Visual effects for active shields
 */

class ShieldEffectRenderer {
  constructor(arenaElement) {
    this.arena = arenaElement;
    this.shieldElements = new Map(); // Map of side -> DOM element
  }

  /**
   * Update shield effects based on current shield state
   * @param {Object} shields - Object with sides as keys { left: true, right: true, etc }
   */
  update(shields = {}) {
    const sides = ['left', 'right', 'top', 'bottom'];

    for (const side of sides) {
      const isActive = shields[side] === true;
      
      if (isActive && !this.shieldElements.has(side)) {
        // Create new shield effect
        this.createShieldEffect(side);
      } else if (!isActive && this.shieldElements.has(side)) {
        // Remove shield effect
        this.removeShieldEffect(side);
      }
    }
  }

  /**
   * Create shield effect element for a side
   */
  createShieldEffect(side) {
    const element = document.createElement('div');
    element.className = `shield-effect ${side}`;
    this.arena.appendChild(element);
    this.shieldElements.set(side, element);
  }

  /**
   * Remove shield effect for a side
   */
  removeShieldEffect(side) {
    const element = this.shieldElements.get(side);
    if (element) {
      element.remove();
      this.shieldElements.delete(side);
    }
  }

  /**
   * Clear all shield effects
   */
  clear() {
    for (const [side, element] of this.shieldElements.entries()) {
      element.remove();
    }
    this.shieldElements.clear();
  }
}

// Create singleton instance
const shieldEffectRenderer = new ShieldEffectRenderer(document.getElementById('arena'));

export default shieldEffectRenderer;
