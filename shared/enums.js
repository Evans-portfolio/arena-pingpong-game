/**
 * Shared enums for client and server
 */

const PlayerSide = {
  LEFT: 'left',
  RIGHT: 'right',
  TOP: 'top',
  BOTTOM: 'bottom'
};

const GameMode = {
  BALL_SIZE_SMALL: 'ball_small',
  BALL_SIZE_LARGE: 'ball_large',
  PADDLE_SIZE_SMALL: 'paddle_small',
  PADDLE_SIZE_LARGE: 'paddle_large',
  SPEED_INCREASE: 'speed_increase'
};

const SessionState = {
  WAITING: 'waiting',
  RUNNING: 'running',
  PAUSED: 'paused',
  ENDED: 'ended'
};

const MessageType = {
  // Client -> Server
  JOIN: 'join',
  LEAVE: 'leave',
  READY: 'ready',
  UNREADY: 'unready',
  INPUT: 'input',
  START_GAME: 'start_game',
  PAUSE_GAME: 'pause_game',
  RESUME_GAME: 'resume_game',
  QUIT_GAME: 'quit_game',
  SELECT_MODE: 'select_mode',

  // Server -> Client
  PLAYER_JOINED: 'player_joined',
  PLAYER_LEFT: 'player_left',
  PLAYER_READY: 'player_ready',
  PLAYER_UNREADY: 'player_unready',
  LOBBY_UPDATE: 'lobby_update',
  GAME_STATE: 'game_state',
  GAME_STARTED: 'game_started',
  GAME_PAUSED: 'game_paused',
  GAME_RESUMED: 'game_resumed',
  GAME_ENDED: 'game_ended',
  MODE_SELECTED: 'mode_selected',
  ERROR: 'error',
  RECONNECT_SUCCESS: 'reconnect_success'
};

const InputAction = {
  MOVE_UP: 'move_up',
  MOVE_DOWN: 'move_down',
  MOVE_LEFT: 'move_left',
  MOVE_RIGHT: 'move_right',
  STOP: 'stop'
};

module.exports = {
  PlayerSide,
  GameMode,
  SessionState,
  MessageType,
  InputAction
};
