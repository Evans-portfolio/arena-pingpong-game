/**
 * Server Entry Point
 * Starts WebSocket server and exposes public join URL
 */

const http = require('http');
const express = require('express');
const path = require('path');
const os = require('os');

// Import managers
const websocketManager = require('./network/websocketManager');
const messageRouter = require('./network/messageRouter');
const roomManager = require('./session/roomManager');

const config = require('../shared/config');

// Create Express app
const app = express();

// Serve static files from public directory
app.use(express.static(path.join(__dirname, '../public')));

// Create HTTP server
const server = http.createServer(app);

// Initialize dependencies
function initializeDependencies() {
  console.log('[Server] Initializing dependencies...');

  // Initialize room manager with websocket manager
  roomManager.initialize(websocketManager);

  // Initialize message router with room manager
  messageRouter.initialize(roomManager);

  // Initialize WebSocket manager with room manager
  websocketManager.initialize(server, messageRouter, roomManager);

  console.log('[Server] Dependencies initialized');
}

// Get local IP address
function getLocalIpAddress() {
  const interfaces = os.networkInterfaces();
  for (const name of Object.keys(interfaces)) {
    for (const iface of interfaces[name]) {
      // Skip internal and non-IPv4 addresses
      if (iface.family === 'IPv4' && !iface.internal) {
        return iface.address;
      }
    }
  }
  return 'localhost';
}

// Start server
function start() {
  initializeDependencies();

  const PORT = config.SERVER_PORT;

  server.listen(PORT, () => {
    const localIp = getLocalIpAddress();

    console.log('\n========================================');
    console.log('🎮  Multiplayer Game Server Started!');
    console.log('========================================');
    console.log(`\n📍 Local Access:`);
    console.log(`   http://localhost:${PORT}`);
    console.log(`\n🌐 Network Access (share with players):`);
    console.log(`   http://${localIp}:${PORT}`);
    console.log('\n========================================\n');
    console.log('✅ Server is ready for connections!');
    console.log(`⚙️  Tick rate: ${config.TICK_RATE} Hz`);
    console.log(`👥 Max players: ${config.MAX_PLAYERS}`);
    console.log('\n========================================\n');
  });

  // Handle graceful shutdown
  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);
}

function shutdown() {
  console.log('\n[Server] Shutting down gracefully...');

  server.close(() => {
    console.log('[Server] HTTP server closed');
    process.exit(0);
  });

  // Force shutdown after 5 seconds
  setTimeout(() => {
    console.error('[Server] Forcing shutdown...');
    process.exit(1);
  }, 5000);
}

// Start the server
start();

module.exports = { app, server };
