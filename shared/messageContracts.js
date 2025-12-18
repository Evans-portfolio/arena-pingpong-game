/**
 * Message contracts between client and server
 * Defines the expected payload structure for each message type
 */

const MessageContracts = {
  // CLIENT -> SERVER

  join: {
    playerName: 'string' // Player's display name
  },

  leave: {
    // No payload needed
  },

  ready: {
    // No payload needed
  },

  unready: {
    // No payload needed
  },

  input: {
    action: 'string', // InputAction enum value
    timestamp: 'number' // Client timestamp for input reconciliation
  },

  start_game: {
    // No payload needed (host only)
  },

  pause_game: {
    // No payload needed (host only)
  },

  resume_game: {
    // No payload needed (host only)
  },

  quit_game: {
    // No payload needed (host only)
  },

  select_mode: {
    mode: 'string', // GameMode enum value
    enabled: 'boolean' // Toggle on/off
  },

  // SERVER -> CLIENT

  player_joined: {
    playerId: 'string',
    playerName: 'string',
    isHost: 'boolean'
  },

  player_left: {
    playerId: 'string',
    playerName: 'string'
  },

  player_ready: {
    playerId: 'string'
  },

  player_unready: {
    playerId: 'string'
  },

  lobby_update: {
    players: 'array', // Array of player objects
    host: 'string', // Host player ID
    modes: 'object', // Selected game modes
    canStart: 'boolean' // Whether game can start
  },

  game_state: {
    timestamp: 'number',
    ball: {
      x: 'number',
      y: 'number',
      velocityX: 'number',
      velocityY: 'number',
      size: 'number'
    },
    paddles: 'object', // Map of side -> paddle state
    scores: 'object', // Map of side -> score
    lives: 'object', // Map of side -> lives remaining
    timer: 'number' // Game time elapsed
  },

  game_started: {
    countdown: 'number', // Seconds until ball launches
    players: 'array', // Players with assigned sides
    modes: 'object' // Active game modes
  },

  game_paused: {
    pausedBy: 'string' // Player ID who paused
  },

  game_resumed: {
    resumedBy: 'string' // Player ID who resumed
  },

  game_ended: {
    winner: 'string', // Player ID or null (draw)
    finalScores: 'object',
    duration: 'number' // Game duration in seconds
  },

  mode_selected: {
    mode: 'string',
    enabled: 'boolean',
    selectedBy: 'string' // Player ID
  },

  error: {
    code: 'string',
    message: 'string'
  },

  reconnect_success: {
    playerId: 'string',
    gameState: 'object' // Current game state if in progress
  }
};

module.exports = MessageContracts;
