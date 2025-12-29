import { connectSocket } from './network/socketClient.js';
import { initStateSync } from './network/stateSync.js';

import { showRoomScreen, handleRoomList, handleRoomCreated, handleRoomJoined, handleRoomError } from './screens/roomScreen.js';
import { showLobbyScreen } from './screens/lobbyScreen.js';
import { showGameScreen } from './screens/gameScreen.js';
import { showEndScreen } from './screens/endScreen.js';

let socket;

export function startApp() {
  console.log('[App] Starting application...');
  socket = connectSocket(handleMessage);
  initStateSync();

  console.log('[App] Showing room screen...');
  showRoomScreen();
  console.log('[App] Application started successfully');
}

function handleMessage(msg) {
  console.log('[App] Received message:', msg.type);
  switch (msg.type) {
    case 'room_list':
      handleRoomList(msg.payload.rooms);
      break;

    case 'room_created':
      handleRoomCreated(msg.payload);
      break;

    case 'room_joined':
      handleRoomJoined(msg.payload);
      break;

    case 'lobby_update':
      showLobbyScreen(msg);
      break;

    case 'player_left':
      handlePlayerLeft(msg.payload);
      break;

    case 'game_started':
      showGameScreen(socket, msg);
      break;

    case 'game_ended':
      showEndScreen(msg);
      break;

    case 'error':
      handleRoomError(msg.payload);
      break;
  }
}

function handlePlayerLeft(payload) {
  const { playerName, wasHost, newHost } = payload;

  // Show notification if host changed
  if (wasHost && newHost) {
    // Get current player ID
    const currentPlayerId = localStorage.getItem('currentPlayerId');

    if (currentPlayerId === newHost) {
      showNotification('You are now the host!', 'success');
    } else {
      showNotification(`${playerName} left. New host assigned.`, 'info');
    }
  }
}

function showNotification(message, type = 'info') {
  // Create notification element
  const notification = document.createElement('div');
  notification.className = `notification notification-${type}`;
  notification.textContent = message;
  notification.style.cssText = `
    position: fixed;
    top: 20px;
    right: 20px;
    padding: 16px 24px;
    background: ${type === 'success' ? 'linear-gradient(135deg, #00ff88, #00cc66)' : 'linear-gradient(135deg, #00d9ff, #0088ff)'};
    color: white;
    border-radius: 12px;
    font-weight: 600;
    box-shadow: 0 8px 24px rgba(0, 0, 0, 0.3);
    z-index: 10000;
    animation: slideInRight 0.3s ease;
  `;

  document.body.appendChild(notification);

  // Auto remove after 3 seconds
  setTimeout(() => {
    notification.style.animation = 'slideOutRight 0.3s ease';
    setTimeout(() => notification.remove(), 300);
  }, 3000);
}

// Wait for DOM to be ready before starting app
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', startApp);
} else {
  startApp();
}
