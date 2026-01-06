/**
 * WebSocket Manager
 * Handles WebSocket connections, join/leave, and reconnection logic
 */

const WebSocket = require('ws');
const { v4: uuidv4 } = require('uuid');
const MessageType = require('./messageTypes');
const config = require('../../shared/config');

class WebSocketManager {
  constructor() {
    this.wss = null;
    this.connections = new Map(); // playerId -> { ws, playerName, roomId, lastPing }
    this.disconnectedPlayers = new Map(); // playerId -> { playerName, roomId, disconnectTime }
    this.messageRouter = null;
    this.roomManager = null;
  }

  /**
   * Initialize WebSocket server
   */
  initialize(server, messageRouter, roomManager) {
    this.messageRouter = messageRouter;
    this.roomManager = roomManager;
    this.wss = new WebSocket.Server({ server });

    this.wss.on('connection', (ws, req) => {
      this.handleConnection(ws, req);
    });

    // Cleanup disconnected players periodically
    setInterval(() => {
      this.cleanupDisconnectedPlayers();
    }, 10000); // Every 10 seconds

    console.log('[WebSocketManager] Initialized');
  }

  /**
   * Handle new WebSocket connection
   */
  handleConnection(ws, req) {
    const clientIp = req.socket.remoteAddress;
    console.log(`[WebSocketManager] New connection from ${clientIp}`);

    // Temporary ID until player joins
    const tempId = uuidv4();
    let playerId = null;

    ws.on('message', (data) => {
      try {
        const message = JSON.parse(data);

        // Handle room-related messages
        if (message.type === 'create_room' && !playerId) {
          playerId = this.handleCreateRoom(ws, message.payload);
        } else if (message.type === 'join_room' && !playerId) {
          playerId = this.handleJoinRoom(ws, message.payload);
        } else if (message.type === 'list_rooms') {
          this.handleListRooms(ws);
        } else if (playerId) {
          // Route other messages to room
          const roomId = this.getRoomId(playerId);
          if (roomId) {
            this.messageRouter.route(playerId, roomId, message);
          }
        } else {
          // Player must create or join a room first
          this.sendError(ws, 'NO_ROOM', 'You must create or join a room first');
        }
      } catch (error) {
        console.error('[WebSocketManager] Error parsing message:', error);
        this.sendError(ws, 'INVALID_MESSAGE', 'Invalid message format');
      }
    });

    ws.on('close', () => {
      if (playerId) {
        this.handlePlayerDisconnect(playerId);
      }
    });

    ws.on('error', (error) => {
      console.error(`[WebSocketManager] WebSocket error for player ${playerId}:`, error);
    });

    ws.on('pong', () => {
      if (playerId && this.connections.has(playerId)) {
        this.connections.get(playerId).lastPing = Date.now();
      }
    });

    // Start heartbeat
    const pingInterval = setInterval(() => {
      if (ws.readyState === WebSocket.OPEN) {
        ws.ping();
      } else {
        clearInterval(pingInterval);
      }
    }, 30000); // Every 30 seconds
  }

  /**
   * Handle create room
   */
  handleCreateRoom(ws, payload) {
    const playerName = this.sanitizePlayerName(payload.playerName);
    const roomName = payload.roomName || null;
    const isSoloMode = payload.isSoloMode || false; // Check if solo mode

    // Check if name is valid
    if (!playerName || playerName.length === 0) {
      this.sendError(ws, 'INVALID_NAME', 'Player name is required');
      return null;
    }

    // Create player ID
    const playerId = uuidv4();

    // Create room (returns roomId and room object)
    const { roomId, room } = this.roomManager.createRoom(playerId, playerName, roomName, isSoloMode);

    // Store connection BEFORE adding player to lobby (so broadcasts work)
    this.connections.set(playerId, {
      ws,
      playerName,
      roomId,
      lastPing: Date.now()
    });

    // Now add the player to the lobby (broadcasts will work now)
    room.addPlayer(playerId, playerName, true);

    console.log(`[WebSocketManager] Player ${playerName} created room ${roomId}`);

    // Send room created confirmation
    this.send(playerId, 'room_created', {
      roomId,
      playerId,
      playerName,
      isHost: true
    });

    return playerId;
  }

  /**
   * Handle join room
   */
  handleJoinRoom(ws, payload) {
    const playerName = this.sanitizePlayerName(payload.playerName);
    const roomId = payload.roomId;

    // Check if name is valid
    if (!playerName || playerName.length === 0) {
      this.sendError(ws, 'INVALID_NAME', 'Player name is required');
      return null;
    }

    // Check if room ID provided
    if (!roomId) {
      this.sendError(ws, 'NO_ROOM_ID', 'Room ID is required');
      return null;
    }

    // Check if room exists
    if (!this.roomManager.roomExists(roomId)) {
      this.sendError(ws, 'ROOM_NOT_FOUND', 'Room not found');
      return null;
    }

    // Check for duplicate names in room
    if (this.isNameTakenInRoom(playerName, roomId)) {
      this.sendError(ws, 'NAME_TAKEN', 'Player name is already taken in this room');
      return null;
    }

    const playerId = uuidv4();

    try {
      // Get room (validates it exists and isn't full)
      const room = this.roomManager.joinRoom(roomId, playerId, playerName);

      // Store connection BEFORE adding player to lobby (so broadcasts work)
      this.connections.set(playerId, {
        ws,
        playerName,
        roomId,
        lastPing: Date.now()
      });

      // Now add the player to the lobby (broadcasts will work now)
      room.addPlayer(playerId, playerName, false);

      console.log(`[WebSocketManager] Player ${playerName} joined room ${roomId}`);

      // Send join success
      this.send(playerId, 'room_joined', {
        roomId,
        playerId,
        playerName,
        isHost: false
      });

      return playerId;
    } catch (error) {
      this.sendError(ws, 'JOIN_FAILED', error.message);
      return null;
    }
  }

  /**
   * Handle list rooms
   */
  handleListRooms(ws) {
    const rooms = this.roomManager.getAvailableRooms();
    const messageStr = JSON.stringify({
      type: 'room_list',
      payload: { rooms }
    });

    if (ws.readyState === WebSocket.OPEN) {
      ws.send(messageStr);
    }
  }

  /**
   * Handle player disconnect
   */
  handlePlayerDisconnect(playerId) {
    const player = this.connections.get(playerId);
    if (!player) return;

    console.log(`[WebSocketManager] Player ${player.playerName} disconnected from room ${player.roomId}`);

    const roomId = player.roomId;
    const room = this.roomManager.getRoom(roomId);

    // If this player paused the game, auto-resume
    if (room && room.sessionState.pausedBy === playerId && room.sessionState.isPaused()) {
      console.log(`[WebSocketManager] Auto-resuming game (pauser disconnected)`);
      room.sessionState.state = 'running';
      room.sessionState.pausedBy = null;
      
      if (room.gameState) {
        room.gameState.resume();
      }
      
      this.broadcastToRoom(roomId, 'game_resumed', {
        resumedBy: 'System (pauser disconnected)'
      });
    }

    // Remove from room
    this.roomManager.leaveRoom(playerId);

    // Remove from active connections
    this.connections.delete(playerId);
  }

  /**
   * Get room ID for player
   */
  getRoomId(playerId) {
    const player = this.connections.get(playerId);
    return player ? player.roomId : null;
  }

  /**
   * Clean up players who have been disconnected too long
   */
  cleanupDisconnectedPlayers() {
    // No longer needed with per-room management
  }

  /**
   * Check if player name is already taken in a specific room
   */
  isNameTakenInRoom(playerName, roomId) {
    for (const player of this.connections.values()) {
      if (player.roomId === roomId && player.playerName === playerName) {
        return true;
      }
    }
    return false;
  }

  /**
   * Sanitize player name
   */
  sanitizePlayerName(name) {
    if (!name || typeof name !== 'string') return '';
    return name.trim().substring(0, config.MAX_NAME_LENGTH);
  }

  /**
   * Send message to specific player
   */
  send(playerId, type, payload = {}) {
    const connection = this.connections.get(playerId);
    if (!connection) return false;

    const message = JSON.stringify({ type, payload });

    if (connection.ws.readyState === WebSocket.OPEN) {
      connection.ws.send(message);
      return true;
    }
    return false;
  }

  /**
   * Broadcast message to all players in a specific room
   */
  broadcastToRoom(roomId, type, payload = {}, excludePlayerId = null) {
    const message = JSON.stringify({ type, payload });
    let sentCount = 0;

    // Only log non-game_state messages to reduce spam
    const shouldLog = type !== 'game_state';
    if (shouldLog) {
      console.log(`[WebSocketManager] Broadcasting ${type} to room ${roomId}`);
    }

    for (const [playerId, connection] of this.connections.entries()) {
      if (connection.roomId !== roomId) continue;
      if (playerId === excludePlayerId) continue;

      if (connection.ws.readyState === WebSocket.OPEN) {
        connection.ws.send(message);
        sentCount++;
      }
    }

    if (shouldLog) {
      console.log(`[WebSocketManager] Broadcast ${type} sent to ${sentCount} player(s)`);
    }
    return sentCount;
  }

  /**
   * Broadcast message to all players (all rooms)
   */
  broadcast(type, payload = {}, excludePlayerId = null) {
    const message = JSON.stringify({ type, payload });
    let sentCount = 0;

    for (const [playerId, connection] of this.connections.entries()) {
      if (playerId === excludePlayerId) continue;

      if (connection.ws.readyState === WebSocket.OPEN) {
        connection.ws.send(message);
        sentCount++;
      }
    }

    return sentCount;
  }

  /**
   * Send error message
   */
  sendError(wsOrPlayerId, code, message) {
    const payload = { code, message };
    const messageStr = JSON.stringify({ type: MessageType.ERROR, payload });

    if (typeof wsOrPlayerId === 'string') {
      // It's a player ID
      const connection = this.connections.get(wsOrPlayerId);
      if (connection && connection.ws.readyState === WebSocket.OPEN) {
        connection.ws.send(messageStr);
      }
    } else {
      // It's a WebSocket
      if (wsOrPlayerId.readyState === WebSocket.OPEN) {
        wsOrPlayerId.send(messageStr);
      }
    }
  }

  /**
   * Get player info
   */
  getPlayer(playerId) {
    return this.connections.get(playerId);
  }

  /**
   * Get connection count
   */
  getConnectionCount() {
    return this.connections.size;
  }

  /**
   * Get players in a specific room
   */
  getPlayersInRoom(roomId) {
    return Array.from(this.connections.entries())
      .filter(([_, data]) => data.roomId === roomId)
      .map(([id, data]) => ({
        id,
        name: data.playerName
      }));
  }
}

module.exports = new WebSocketManager();
