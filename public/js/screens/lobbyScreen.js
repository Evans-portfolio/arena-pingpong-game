/**
 * Lobby Screen - Shows players waiting to start game
 */

import { send } from '../network/socketClient.js';

let currentLobbyState = null;

export function showLobbyScreen(msg) {
  const lobbyData = msg.payload;
  currentLobbyState = lobbyData;

  // Hide other screens
  document.getElementById('game').hidden = true;
  document.getElementById('lobby').hidden = false;

  renderLobby(lobbyData);
}

function renderLobby(data) {
  const lobbyDiv = document.getElementById('lobby');

  const playersList = data.players.map(p => {
    const readyStatus = p.ready ? '✓ Ready' : '⏳ Not Ready';
    const isHost = p.id === data.host ? ' (Host)' : '';
    return `
      <div class="player-item">
        <span>${p.name}${isHost}</span>
        <span>${readyStatus}</span>
      </div>
    `;
  }).join('');

  const modesList = data.modes && data.modes.length > 0
    ? data.modes.map(m => `<li>${formatModeName(m)}</li>`).join('')
    : '<li>Standard Mode</li>';

  lobbyDiv.innerHTML = `
    <h1>Lobby</h1>
    <div id="lobbyContent">
      <h2>Players (${data.players.length}/4)</h2>
      <div id="playersList">
        ${playersList}
      </div>

      <h3>Game Modes</h3>
      <ul id="modesList">
        ${modesList}
      </ul>

      <div id="lobbyActions">
        <button id="readyBtn" class="menu-btn">Ready</button>
        ${data.host ? '<button id="startGameBtn" class="menu-btn" disabled>Start Game</button>' : ''}
        <button id="leaveLobbyBtn" class="menu-btn">Leave Lobby</button>
      </div>
    </div>
  `;

  // Set up event handlers
  const readyBtn = document.getElementById('readyBtn');
  if (readyBtn) {
    // Check if current player is ready
    const currentPlayer = data.players.find(p => p.id === getCurrentPlayerId());
    const isReady = currentPlayer ? currentPlayer.ready : false;

    readyBtn.textContent = isReady ? 'Unready' : 'Ready';
    readyBtn.onclick = () => {
      if (isReady) {
        send('unready');
      } else {
        send('ready');
      }
    };
  }

  const startGameBtn = document.getElementById('startGameBtn');
  if (startGameBtn) {
    startGameBtn.disabled = !data.canStart;
    startGameBtn.onclick = () => {
      send('start_game');
    };
  }

  const leaveLobbyBtn = document.getElementById('leaveLobbyBtn');
  if (leaveLobbyBtn) {
    leaveLobbyBtn.onclick = () => {
      send('leave');
      location.reload(); // Reload to go back to room selection
    };
  }
}

function formatModeName(mode) {
  return mode.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
}

// Store player ID from room creation/join
let currentPlayerId = null;

// Listen for room_created and room_joined messages to store player ID
document.addEventListener('server-message', (e) => {
  const msg = e.detail;
  if (msg.type === 'room_created' || msg.type === 'room_joined') {
    currentPlayerId = msg.payload.playerId;
  }
});

function getCurrentPlayerId() {
  return currentPlayerId;
}
