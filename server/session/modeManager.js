/**
 * Mode Manager
 * Manages selected game modes (ball/paddle/speed)
 */

const { GameMode } = require('../../shared/enums');

class ModeManager {
  constructor() {
    this.selectedModes = new Map(); // mode -> boolean
    this.initializeModes();
  }

  /**
   * Initialize all modes to false
   */
  initializeModes() {
    Object.values(GameMode).forEach(mode => {
      this.selectedModes.set(mode, false);
    });
  }

  /**
   * Set mode enabled/disabled
   */
  setMode(mode, enabled) {
    if (!Object.values(GameMode).includes(mode)) {
      console.warn(`[ModeManager] Unknown mode: ${mode}`);
      return false;
    }

    // Handle mutually exclusive modes
    if (enabled) {
      this.handleExclusiveModes(mode);
    }

    this.selectedModes.set(mode, enabled);
    console.log(`[ModeManager] Mode ${mode} ${enabled ? 'enabled' : 'disabled'}`);
    return true;
  }

  /**
   * Handle mutually exclusive modes
   */
  handleExclusiveModes(mode) {
    // Ball size modes are mutually exclusive
    if (mode === GameMode.BALL_SIZE_SMALL || mode === GameMode.BALL_SIZE_LARGE) {
      this.selectedModes.set(GameMode.BALL_SIZE_SMALL, false);
      this.selectedModes.set(GameMode.BALL_SIZE_LARGE, false);
    }

    // Paddle size modes are mutually exclusive
    if (mode === GameMode.PADDLE_SIZE_SMALL || mode === GameMode.PADDLE_SIZE_LARGE) {
      this.selectedModes.set(GameMode.PADDLE_SIZE_SMALL, false);
      this.selectedModes.set(GameMode.PADDLE_SIZE_LARGE, false);
    }
  }

  /**
   * Check if mode is enabled
   */
  isModeEnabled(mode) {
    return this.selectedModes.get(mode) === true;
  }

  /**
   * Get all selected modes
   */
  getSelectedModes() {
    const modes = {};
    for (const [mode, enabled] of this.selectedModes.entries()) {
      modes[mode] = enabled;
    }
    return modes;
  }

  /**
   * Get active modes (only enabled ones)
   */
  getActiveModes() {
    const active = [];
    for (const [mode, enabled] of this.selectedModes.entries()) {
      if (enabled) {
        active.push(mode);
      }
    }
    return active;
  }

  /**
   * Get ball size based on selected modes
   */
  getBallSize(defaultSize) {
    if (this.isModeEnabled(GameMode.BALL_SIZE_SMALL)) {
      return require('../../shared/config').BALL_SIZE_SMALL;
    }
    if (this.isModeEnabled(GameMode.BALL_SIZE_LARGE)) {
      return require('../../shared/config').BALL_SIZE_LARGE;
    }
    return defaultSize;
  }

  /**
   * Get paddle dimensions based on selected modes
   */
  getPaddleDimensions(defaultWidth, defaultHeight) {
    const config = require('../../shared/config');

    let width = defaultWidth;
    let height = defaultHeight;

    if (this.isModeEnabled(GameMode.PADDLE_SIZE_SMALL)) {
      width = config.PADDLE_WIDTH_SMALL;
      height = config.PADDLE_HEIGHT_SMALL;
    } else if (this.isModeEnabled(GameMode.PADDLE_SIZE_LARGE)) {
      width = config.PADDLE_WIDTH_LARGE;
      height = config.PADDLE_HEIGHT_LARGE;
    }

    return { width, height };
  }

  /**
   * Check if speed increase mode is enabled
   */
  isSpeedIncreaseEnabled() {
    return this.isModeEnabled(GameMode.SPEED_INCREASE);
  }

  /**
   * Reset all modes
   */
  reset() {
    this.initializeModes();
    console.log('[ModeManager] All modes reset');
  }

  /**
   * Get modes as object for broadcasting
   */
  toObject() {
    return this.getSelectedModes();
  }
}

module.exports = new ModeManager();
