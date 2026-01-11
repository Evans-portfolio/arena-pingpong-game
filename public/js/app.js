import { connectSocket } from './network/socketClient.js';
import { initStateSync } from './network/stateSync.js';
import { initScaler } from './utils/scaler.js';
import { play, enable } from './systems/audioSystem.js';

import { showRoomScreen, showJoinRoomPrefilled, handleRoomList, handleRoomCreated, handleRoomJoined, handleRoomError } from './screens/roomScreen.js';
import { showLobbyScreen } from './screens/lobbyScreen.js';
import { showGameScreen } from './screens/gameScreen.js';
import { showEndScreen } from './screens/endScreen.js';
import { showPauseMenu, hidePauseMenu, showToast } from './screens/pauseMenu.js';

let socket;

export function startApp() {
  console.log('[App] Starting application...');
  initScaler(); // Init dynamic scaling
  socket = connectSocket(handleMessage);
  initStateSync();

  console.log('[App] Showing room screen...');
  showRoomScreen();

  // Deep-link support: /?room=ABC123
  try {
    const params = new URLSearchParams(window.location.search);
    const room = params.get('room');
    if (room && room.trim()) {
      showJoinRoomPrefilled(room.trim());
    }
  } catch {
    // ignore
  }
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
      play('gameStart');
      showGameScreen(socket, msg);
      break;

    case 'game_ended':
      play('gameEnd');
      showEndScreen(msg);
      break;

    case 'game_paused':
      handleGamePaused(msg.payload);
      break;

    case 'game_resumed':
      handleGameResumed(msg.payload);
      break;

    case 'player_quit':
      handlePlayerQuit(msg.payload);
      break;

    case 'play_sound':
      if (msg.payload && msg.payload.sound) {
        play(msg.payload.sound);
      }
      break;

    case 'error':
      handleRoomError(msg.payload);
      break;
  }
}

function handleGamePaused(payload) {
  const { pausedBy, pausedById } = payload;
  console.log('[App] game_paused received:', payload);

  // Validate that we have pausedById
  if (!pausedById) {
    console.warn('[App] game_paused received without pausedById - ignoring');
    return;
  }

  console.log('[App] Game paused by:', pausedBy, 'ID:', pausedById);

  // Show pause menu overlay
  showPauseMenu(pausedBy, pausedById);

  // Show toast notification
  showToast('||', `<strong>${pausedBy}</strong> paused the game`);
}

function handleGameResumed(payload) {
  const { resumedBy } = payload;
  console.log('[App] Game resumed by:', resumedBy);

  // Hide pause menu
  hidePauseMenu();

  // Show toast notification
  showToast('▶', `<strong>${resumedBy}</strong> resumed the game`);
}

function handlePlayerQuit(payload) {
  const { playerName } = payload;
  console.log('[App] Player quit:', playerName);

  // Show toast notification
  showToast('✕', `<strong>${playerName}</strong> quit the game`, 4000);
}

function handlePlayerLeft(payload) {
  const { playerName, wasHost, newHost } = payload;

  // Show notification if host changed
  if (wasHost && newHost) {
    // Get current player ID
    let currentPlayerId = null;
    try {
      currentPlayerId = sessionStorage.getItem('currentPlayerId');
    } catch {
      // ignore
    }
    if (!currentPlayerId) {
      try {
        currentPlayerId = localStorage.getItem('currentPlayerId');
      } catch {
        // ignore
      }
    }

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
