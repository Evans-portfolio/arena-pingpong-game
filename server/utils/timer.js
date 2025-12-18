/**
 * Shared game timer utility
 */

class Timer {
  constructor() {
    this.startTime = null;
    this.pauseTime = null;
    this.pausedDuration = 0;
  }

  /**
   * Start the timer
   */
  start() {
    this.startTime = Date.now();
    this.pauseTime = null;
    this.pausedDuration = 0;
  }

  /**
   * Pause the timer
   */
  pause() {
    if (this.pauseTime) return; // Already paused
    this.pauseTime = Date.now();
  }

  /**
   * Resume the timer
   */
  resume() {
    if (!this.pauseTime) return; // Not paused

    this.pausedDuration += Date.now() - this.pauseTime;
    this.pauseTime = null;
  }

  /**
   * Get elapsed time in seconds
   */
  getElapsed() {
    if (!this.startTime) return 0;

    const now = this.pauseTime || Date.now();
    return (now - this.startTime - this.pausedDuration) / 1000;
  }

  /**
   * Reset the timer
   */
  reset() {
    this.startTime = null;
    this.pauseTime = null;
    this.pausedDuration = 0;
  }

  /**
   * Check if timer is running
   */
  isRunning() {
    return this.startTime !== null && this.pauseTime === null;
  }
}

module.exports = Timer;
