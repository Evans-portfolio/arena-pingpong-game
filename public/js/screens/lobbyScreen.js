/**
 * Lobby Screen - Shows players waiting to start game
 */

import { send } from '../network/socketClient.js';
import { getRoomId, getRoomName, getIsSoloMode, getInviteLink, copyToClipboard } from '../shared/roomContext.js';

let currentLobbyState = null;

export function rerenderLobby() {
  if (!currentLobbyState) return;
  renderLobby(currentLobbyState);
}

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

  const roomId = getRoomId();
  const inviteLink = getInviteLink();
  const roomName = getRoomName();
  const isSoloMode = getIsSoloMode();

  const inviteCard = roomId && !isSoloMode ? `
    <div class="invite-card">
      <div class="invite-title">
        <h3>Room code</h3>
        <span class="invite-badge" id="roomCodeBadge">${roomId}</span>
      </div>
      ${roomName ? `<p class="invite-hint">Room name: <strong>${escapeHtml(roomName)}</strong></p>` : ''}
      <p class="invite-hint">Share this room code with friends, or copy an invite link.</p>
      <div class="invite-row">
        <button id="copyCodeBtn" class="menu-btn invite-btn">Copy code</button>
        <button id="copyLinkBtn" class="menu-btn invite-btn">Copy invite link</button>
      </div>
    </div>
  ` : '';

  const playersList = data.players.map(p => {
    const readyStatus = p.ready ? '✓ Ready' : 'Not Ready';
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

  const isHost = data.players.find(p => p.id === getCurrentPlayerId())?.id === data.host;

  const gameSettings = isHost ? `
    <h3>Game Settings (Host Only)</h3>
    <div class="game-settings">
      <div class="setting-item">
        <label for="ballSpeed">Ball Speed: <span id="ballSpeedValue">1.0x</span></label>
        <input type="range" id="ballSpeed" min="0.5" max="2.0" step="0.1" value="1.0" />
      </div>
      <div class="setting-item">
        <label for="gameTimeLimit">Time Limit: <span id="timeLimitValue">None</span></label>
        <select id="gameTimeLimit">
          <option value="0">No Limit</option>
          <option value="60">1 Minute</option>
          <option value="120">2 Minutes</option>
          <option value="180">3 Minutes</option>
          <option value="300">5 Minutes</option>
          <option value="600">10 Minutes</option>
        </select>
      </div>
    </div>
  ` : '';

  lobbyDiv.innerHTML = `
    <h1>Lobby</h1>
    <div id="lobbyContent">
      ${inviteCard}
      <h2>Players (${data.players.length}/4)</h2>
      <div id="playersList">
        ${playersList}
      </div>

      <h3>Game Modes</h3>
      <ul id="modesList">
        ${modesList}
      </ul>

      ${gameSettings}

      <div id="lobbyActions">
        <button id="readyBtn" class="menu-btn">Ready</button>
        ${isHost ? '<button id="startGameBtn" class="menu-btn" disabled>Start Game</button>' : ''}
        <button id="leaveLobbyBtn" class="menu-btn">Leave Lobby</button>
      </div>
    </div>
  `;

  // Set up event handlers
  const copyCodeBtn = document.getElementById('copyCodeBtn');
  if (copyCodeBtn && roomId) {
    copyCodeBtn.onclick = async () => {
      const ok = await copyToClipboard(roomId);
      copyCodeBtn.textContent = ok ? 'Copied!' : 'Copy failed';
      setTimeout(() => (copyCodeBtn.textContent = 'Copy code'), 1200);
    };
  }

  const copyLinkBtn = document.getElementById('copyLinkBtn');
  if (copyLinkBtn && inviteLink) {
    copyLinkBtn.onclick = async () => {
      const ok = await copyToClipboard(inviteLink);
      copyLinkBtn.textContent = ok ? 'Copied!' : 'Copy failed';
      setTimeout(() => (copyLinkBtn.textContent = 'Copy invite link'), 1200);
    };
  }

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

  // Game settings event handlers (host only)
  const ballSpeedSlider = document.getElementById('ballSpeed');
  if (ballSpeedSlider) {
    ballSpeedSlider.oninput = (e) => {
      const value = parseFloat(e.target.value);
      document.getElementById('ballSpeedValue').textContent = `${value.toFixed(1)}x`;
      send('update_settings', { ballSpeed: value });
    };
  }

  const timeLimitSelect = document.getElementById('gameTimeLimit');
  if (timeLimitSelect) {
    timeLimitSelect.onchange = (e) => {
      const value = parseInt(e.target.value);
      const text = value === 0 ? 'None' : `${Math.floor(value / 60)} Min`;
      document.getElementById('timeLimitValue').textContent = text;
      send('update_settings', { timeLimit: value });
    };
  }
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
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

    // Store per-tab so multiple tabs/windows don't overwrite each other's identity.
    // (localStorage is shared across tabs, including incognito windows.)
    try {
      sessionStorage.setItem('currentPlayerId', String(currentPlayerId));
    } catch {
      // Ignore storage failures in strict privacy contexts.
    }
  }
});

function getCurrentPlayerId() {
  if (currentPlayerId) return currentPlayerId;
  try {
    return sessionStorage.getItem('currentPlayerId');
  } catch {
    return null;
  }
}
