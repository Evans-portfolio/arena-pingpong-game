/**
 * Shared configuration for game defaults
 */

const config = {
  // Network
  SERVER_PORT: process.env.PORT || 3000,
  TICK_RATE: 60, // Server updates per second

  // Arena
  ARENA_WIDTH: 800,
  ARENA_HEIGHT: 600,

  // Ball
  BALL_SIZE: 15,
  BALL_SIZE_SMALL: 10,
  BALL_SIZE_LARGE: 25,
  BALL_INITIAL_SPEED: 5,
  BALL_MAX_SPEED: 15,
  BALL_SPEED_INCREMENT: 0.1, // Per second in speed mode

  // Paddle
  PADDLE_WIDTH: 15,
  PADDLE_HEIGHT: 80,
  PADDLE_WIDTH_SMALL: 10,
  PADDLE_HEIGHT_SMALL: 60,
  PADDLE_WIDTH_LARGE: 20,
  PADDLE_HEIGHT_LARGE: 120,
  PADDLE_SPEED: 7,
  PADDLE_EDGE_MARGIN: 10, // Distance from arena edge

  // Game Rules
  MAX_PLAYERS: 4,
  INITIAL_LIVES: 3,
  SCORE_TO_WIN: 5,

  // Session
  MIN_PLAYERS_TO_START: 1, // Allow single player for testing
  MAX_NAME_LENGTH: 20,
  RECONNECT_TIMEOUT: 30000, // 30 seconds

  // Timing
  COUNTDOWN_SECONDS: 3
};

module.exports = config;
