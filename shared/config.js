/**
 * Shared configuration for game defaults
 */

const config = {
  // Network
  SERVER_PORT: process.env.PORT || 3000,
  TICK_RATE: 60, // Server updates per second

  // Arena
  ARENA_WIDTH: 800,
  ARENA_HEIGHT: 800,

  // Ball
  BALL_SIZE: 15,
  BALL_SIZE_SMALL: 10,
  BALL_SIZE_LARGE: 25,
  BALL_INITIAL_SPEED: 5,
  BALL_MAX_SPEED: 15,
  BALL_SPEED_INCREMENT: 0.1, // Per second in speed mode
  BALL_SPEED_INCREASE_PER_HIT: 1.02, // 2% speed increase per paddle hit
  BALL_RESPAWN_TIMEOUT: 7000, // Auto-respawn after 7 seconds of no contact (ms)

  // Paddle
  PADDLE_WIDTH: 15,
  PADDLE_HEIGHT: 80,
  PADDLE_WIDTH_SMALL: 10,
  PADDLE_HEIGHT_SMALL: 60,
  PADDLE_WIDTH_LARGE: 20,
  PADDLE_HEIGHT_LARGE: 120,
  PADDLE_SPEED: 7,
  PADDLE_EDGE_MARGIN: 30, // Distance from arena edge (Increased for visual uniformity)
  DASH_SPEED_MULTIPLIER: 2, // 2x speed during dash
  DASH_DURATION: 300, // Dash lasts 0.3 seconds (ms)
  DASH_COOLDOWN: 3000, // 3 second cooldown after dash (ms)

  // Game Rules
  MAX_PLAYERS: 4,
  INITIAL_LIVES: 5, // Each player starts with 5 lives
  SCORE_TO_WIN: 5,
  POINTS_PER_PADDLE_HIT: 10, // +10 points for each successful deflection
  POINTS_PER_POWERUP: 50, // +50 points for collecting power-up
  POINTS_PER_REMAINING_LIFE: 100, // +100 points per remaining life at victory (winner only)

  // Power-ups
  POWERUP_SPAWN_MIN_INTERVAL: 10000, // Minimum 10 seconds between spawns (ms)
  POWERUP_SPAWN_MAX_INTERVAL: 15000, // Maximum 15 seconds between spawns (ms)
  POWERUP_MAX_ACTIVE: 2, // Maximum 2 power-ups on field at once
  POWERUP_SIZE: 20, // Power-up collision radius
  POWERUP_MARGIN: 100, // Distance from arena edges for spawn

  // Power-up effects
  POWERUP_SPEED_BOOST_MULTIPLIER: 1.3, // +30% paddle speed
  POWERUP_SPEED_BOOST_DURATION: 5000, // 5 seconds (ms)
  POWERUP_ENLARGE_MULTIPLIER: 1.4, // +40% paddle size
  POWERUP_ENLARGE_DURATION: 10000, // 10 seconds (ms)
  POWERUP_SLOW_BALL_MULTIPLIER: 0.7, // -30% ball speed
  POWERUP_SLOW_BALL_DURATION: 5000, // 5 seconds (ms)
  POWERUP_MAX_LIVES: 5, // Maximum lives after extra life power-up

  // Session
  MIN_PLAYERS_TO_START: 1, // Allow solo play (1 player) or multiplayer (2-4 players)
  MAX_NAME_LENGTH: 20,
  RECONNECT_TIMEOUT: 30000, // 30 seconds

  // Timing
  COUNTDOWN_SECONDS: 3
};

module.exports = config;
