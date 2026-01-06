/**
 * Room Manager - Manages multiple game rooms
 * Each room has its own lobby, game state, and players
 */

const { v4: uuidv4 } = require('uuid');
const LobbyManager = require('./lobbyManager');
const SessionStateManager = require('./sessionState');
const PlayerManager = require('./playerManager');
const GameState = require('../game/gameState');
const { SessionState } = require('../../shared/enums');

class Room {
  constructor(roomId, hostPlayerId, hostPlayerName, roomName, websocketManager, isSoloMode = false) {
    this.roomId = roomId;
    this.roomName = roomName || `${hostPlayerName}'s Room`;
    this.hostPlayerId = hostPlayerId;
    this.createdAt = Date.now();
    this.maxPlayers = 4;
    this.websocketManager = websocketManager;
    this.isSoloMode = isSoloMode; // Track if this is a solo game

    // Game settings (defaults)
    this.settings = {
      ballSpeed: 1.0,    // Ball speed multiplier (0.5x to 2.0x)
      timeLimit: 0       // Time limit in seconds (0 = no limit)
    };

    // Create instances for this room
    this.lobbyManager = new LobbyManager();
    this.sessionState = new SessionStateManager();
    this.playerManager = new PlayerManager();
    this.gameState = new GameState();

    // Initialize dependencies
    this.sessionState.initialize({
      gameState: this.gameState,
      lobbyManager: this.lobbyManager,
      playerManager: this.playerManager,
      websocketManager: this.websocketManager,
      roomId: this.roomId,
      room: this
    });

    // Set dependencies for game state (including sessionState)
    this.gameState.setDependencies(this.websocketManager, this.playerManager, this.roomId, this.sessionState);

    this.lobbyManager.initialize({
      playerManager: this.playerManager,
      sessionState: this.sessionState,
      websocketManager: this.websocketManager,
      room: this // Pass room reference
    });

    this.lobbyManager.setRoomId(this.roomId);
  }

  getPlayerCount() {
    return this.playerManager.getPlayerCount();
  }

  isFull() {
    return this.getPlayerCount() >= this.maxPlayers;
  }

  isEmpty() {
    return this.getPlayerCount() === 0;
  }

  hasPlayer(playerId) {
    return this.playerManager.hasPlayer(playerId);
  }

  addPlayer(playerId, playerName, isHost) {
    this.lobbyManager.addPlayer(playerId, playerName, isHost);
  }

  removePlayer(playerId) {
    const wasHost = playerId === this.hostPlayerId;
    this.lobbyManager.removePlayer(playerId);

    // Update room's hostPlayerId if host changed
    if (wasHost && this.lobbyManager.hostId) {
      this.hostPlayerId = this.lobbyManager.hostId;
      console.log(`[Room ${this.roomId}] Host updated to ${this.hostPlayerId}`);
    }
  }

  getRoomInfo() {
    return {
      roomId: this.roomId,
      roomName: this.roomName,
      hostPlayerId: this.hostPlayerId,
      playerCount: this.getPlayerCount(),
      maxPlayers: this.maxPlayers,
      isFull: this.isFull(),
      createdAt: this.createdAt,
      state: this.sessionState.getState()
    };
  }

  updateSetting(key, value) {
    if (this.settings.hasOwnProperty(key)) {
      this.settings[key] = value;
      console.log(`[Room ${this.roomId}] Setting ${key} updated to ${value}`);
    }
  }

  getSettings() {
    return { ...this.settings };
  }

  /**
   * Reset room for rematch after game ends
   * Keeps all players, returns to WAITING state
   */
  resetForRematch() {
    console.log(`[Room ${this.roomId}] Resetting for rematch`);

    // Reset session state to WAITING
    this.sessionState.state = SessionState.WAITING;

    // Create new game state
    this.gameState = new GameState();
    this.gameState.setDependencies(this.websocketManager, this.playerManager, this.roomId, this.sessionState);

    // Re-link sessionState with new gameState
    this.sessionState.gameState = this.gameState;

    // Reset lobby state - set host as ready automatically
    this.lobbyManager.resetReadyPlayers();
    this.lobbyManager.setPlayerReady(this.hostPlayerId, true);

    console.log(`[Room ${this.roomId}] Rematch ready - players remain in room`);
  }
}

class RoomManager {
  constructor() {
    this.rooms = new Map(); // roomId -> Room
    this.playerRooms = new Map(); // playerId -> roomId
    this.websocketManager = null;
  }

  /**
   * Initialize with websocket manager
   */
  initialize(websocketManager) {
    this.websocketManager = websocketManager;
  }

  /**
   * Create a new room
   */
  createRoom(hostPlayerId, hostPlayerName, roomName, isSoloMode = false) {
    const roomId = this.generateRoomCode();
    const room = new Room(roomId, hostPlayerId, hostPlayerName, roomName, this.websocketManager, isSoloMode);

    this.rooms.set(roomId, room);
    this.playerRooms.set(hostPlayerId, roomId);

    const modeType = isSoloMode ? 'Solo' : 'Multiplayer';
    console.log(`[RoomManager] ${modeType} room created: ${roomId} by ${hostPlayerName}`);
    return { roomId, room };
  }

  /**
   * Join an existing room
   */
  joinRoom(roomId, playerId, playerName) {
    const room = this.rooms.get(roomId);

    if (!room) {
      throw new Error('Room not found');
    }

    if (room.isFull()) {
      throw new Error('Room is full');
    }

    // Store player-room mapping
    this.playerRooms.set(playerId, roomId);

    console.log(`[RoomManager] Player ${playerName} joining room ${roomId}`);
    return room;
  }

  /**
   * Leave a room
   */
  leaveRoom(playerId) {
    const roomId = this.playerRooms.get(playerId);
    if (!roomId) return;

    const room = this.rooms.get(roomId);
    if (!room) return;

    room.removePlayer(playerId);
    this.playerRooms.delete(playerId);

    // Delete room if empty
    if (room.isEmpty()) {
      this.rooms.delete(roomId);
      console.log(`[RoomManager] Room ${roomId} deleted (empty)`);
    }
  }

  /**
   * Get room by ID
   */
  getRoom(roomId) {
    return this.rooms.get(roomId);
  }

  /**
   * Get room for a specific player
   */
  getRoomByPlayerId(playerId) {
    const roomId = this.playerRooms.get(playerId);
    return roomId ? this.rooms.get(roomId) : null;
  }

  /**
   * Get list of all available rooms
   */
  getAvailableRooms() {
    return Array.from(this.rooms.values())
      .filter(room => !room.isFull())
      .map(room => room.getRoomInfo());
  }

  /**
   * Get all rooms
   */
  getAllRooms() {
    return Array.from(this.rooms.values()).map(room => room.getRoomInfo());
  }

  /**
   * Generate a random 6-character room code
   */
  generateRoomCode() {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // Exclude confusing chars
    let code = '';
    for (let i = 0; i < 6; i++) {
      code += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return code;
  }

  /**
   * Check if room exists
   */
  roomExists(roomId) {
    return this.rooms.has(roomId);
  }
}

// Singleton instance
const roomManager = new RoomManager();
module.exports = roomManager;
