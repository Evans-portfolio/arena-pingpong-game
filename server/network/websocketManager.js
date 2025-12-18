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
    this.connections = new Map(); // playerId -> { ws, playerName, isHost, lastPing }
    this.disconnectedPlayers = new Map(); // playerId -> { playerName, disconnectTime }
    this.messageRouter = null;
  }

  /**
   * Initialize WebSocket server
   */
  initialize(server, messageRouter) {
    this.messageRouter = messageRouter;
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

        // Handle join message specially to assign player ID
        if (message.type === MessageType.JOIN && !playerId) {
          playerId = this.handlePlayerJoin(ws, message.payload);
        } else if (playerId) {
          // Route other messages
          this.messageRouter.route(playerId, message);
        } else {
          // Player must join first
          this.sendError(ws, 'NOT_JOINED', 'You must join the game first');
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
   * Handle player join
   */
  handlePlayerJoin(ws, payload) {
    const playerName = this.sanitizePlayerName(payload.playerName);

    // Check if name is valid
    if (!playerName || playerName.length === 0) {
      this.sendError(ws, 'INVALID_NAME', 'Player name is required');
      return null;
    }

    // Check for duplicate names
    if (this.isNameTaken(playerName)) {
      this.sendError(ws, 'NAME_TAKEN', 'Player name is already taken');
      return null;
    }

    // Check if reconnecting
    const reconnectId = this.findDisconnectedPlayer(playerName);
    const playerId = reconnectId || uuidv4();
    const isHost = this.connections.size === 0; // First player is host

    // Store connection
    this.connections.set(playerId, {
      ws,
      playerName,
      isHost,
      lastPing: Date.now()
    });

    // Remove from disconnected list if reconnecting
    if (reconnectId) {
      this.disconnectedPlayers.delete(reconnectId);
      console.log(`[WebSocketManager] Player ${playerName} reconnected`);

      // Send reconnect success
      this.send(playerId, MessageType.RECONNECT_SUCCESS, {
        playerId,
        gameState: this.messageRouter.getGameState()
      });
    } else {
      console.log(`[WebSocketManager] Player ${playerName} joined (ID: ${playerId}, Host: ${isHost})`);
    }

    // Notify message router about join
    this.messageRouter.onPlayerJoin(playerId, playerName, isHost);

    return playerId;
  }

  /**
   * Handle player disconnect
   */
  handlePlayerDisconnect(playerId) {
    const player = this.connections.get(playerId);
    if (!player) return;

    console.log(`[WebSocketManager] Player ${player.playerName} disconnected`);

    // Move to disconnected list for potential reconnect
    this.disconnectedPlayers.set(playerId, {
      playerName: player.playerName,
      disconnectTime: Date.now()
    });

    // Remove from active connections
    this.connections.delete(playerId);

    // Notify message router
    this.messageRouter.onPlayerLeave(playerId);

    // If host disconnected, transfer host
    if (player.isHost && this.connections.size > 0) {
      this.transferHost();
    }
  }

  /**
   * Transfer host to next player
   */
  transferHost() {
    const firstPlayer = this.connections.entries().next().value;
    if (firstPlayer) {
      const [newHostId, playerData] = firstPlayer;
      playerData.isHost = true;
      console.log(`[WebSocketManager] Host transferred to ${playerData.playerName}`);
      this.messageRouter.onHostTransfer(newHostId);
    }
  }

  /**
   * Clean up players who have been disconnected too long
   */
  cleanupDisconnectedPlayers() {
    const now = Date.now();
    const toRemove = [];

    for (const [playerId, data] of this.disconnectedPlayers.entries()) {
      if (now - data.disconnectTime > config.RECONNECT_TIMEOUT) {
        toRemove.push(playerId);
      }
    }

    toRemove.forEach(playerId => {
      const data = this.disconnectedPlayers.get(playerId);
      console.log(`[WebSocketManager] Player ${data.playerName} timed out`);
      this.disconnectedPlayers.delete(playerId);
      this.messageRouter.onPlayerTimeout(playerId);
    });
  }

  /**
   * Find disconnected player by name for reconnect
   */
  findDisconnectedPlayer(playerName) {
    for (const [playerId, data] of this.disconnectedPlayers.entries()) {
      if (data.playerName === playerName) {
        return playerId;
      }
    }
    return null;
  }

  /**
   * Check if player name is already taken
   */
  isNameTaken(playerName) {
    for (const player of this.connections.values()) {
      if (player.playerName === playerName) {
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
   * Broadcast message to all players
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
   * Get all connected players
   */
  getAllPlayers() {
    return Array.from(this.connections.entries()).map(([id, data]) => ({
      id,
      name: data.playerName,
      isHost: data.isHost
    }));
  }

  /**
   * Get host player ID
   */
  getHostId() {
    for (const [playerId, data] of this.connections.entries()) {
      if (data.isHost) return playerId;
    }
    return null;
  }

  /**
   * Check if player is host
   */
  isHost(playerId) {
    const player = this.connections.get(playerId);
    return player ? player.isHost : false;
  }

  /**
   * Get connection count
   */
  getConnectionCount() {
    return this.connections.size;
  }
}

module.exports = new WebSocketManager();
