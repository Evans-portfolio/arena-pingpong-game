/**
 * Server-specific constants
 * Re-exports shared config and adds server-only constants
 */

const sharedConfig = require('../../shared/config');

const constants = {
  ...sharedConfig,

  // Server-specific
  BROADCAST_INTERVAL: 1000 / sharedConfig.TICK_RATE, // ms per tick
  MAX_RECONNECT_TIME: 30000, // 30 seconds
  HEARTBEAT_INTERVAL: 30000, // 30 seconds

  // Physics
  COLLISION_TOLERANCE: 0.1,
  VELOCITY_MIN: 0.1
};

module.exports = constants;
