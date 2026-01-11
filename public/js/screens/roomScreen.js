/**
 * Room Screen - Create or Join Room
 */

import { send } from '../network/socketClient.js';
import { enable } from '../systems/audioSystem.js';
import { setRoomContext } from '../shared/roomContext.js';
import { rerenderLobby } from './lobbyScreen.js';

let currentScreen = 'mode'; // 'mode', 'menu', 'create', 'join', 'solo'
let lastEnteredRoomName = '';

export function showRoomScreen() {
  console.log('[RoomScreen] Showing room screen...');
  hideAllScreens();
  document.getElementById('lobby').hidden = false;

  renderModeSelection();
  console.log('[RoomScreen] Room screen rendered');
}

function hideAllScreens() {
  document.getElementById('lobby').hidden = true;
  document.getElementById('game').hidden = true;
}

function renderModeSelection() {
  const lobbyDiv = document.getElementById('lobby');
  lobbyDiv.innerHTML = `
    <h1>4-Player Pong</h1>
    <div class="mode-selection">
      <h2>Choose Game Mode</h2>
      <div class="mode-buttons">
        <button id="soloModeBtn" class="menu-btn mode-btn solo-mode-btn">
          <span class="mode-icon">1P</span>
          <span class="mode-title">Solo Play</span>
          <span class="mode-desc">Practice alone and improve your skills</span>
        </button>
        <button id="multiplayerModeBtn" class="menu-btn mode-btn multiplayer-mode-btn">
          <span class="mode-icon">MP</span>
          <span class="mode-title">Multiplayer</span>
          <span class="mode-desc">Play with friends online</span>
        </button>
      </div>
    </div>
  `;

  document.getElementById('soloModeBtn').onclick = () => {
    enable(); // Enable audio on first user interaction
    showSoloSetup();
  };
  document.getElementById('multiplayerModeBtn').onclick = () => {
    enable(); // Enable audio on first user interaction
    renderRoomMenu();
  };
}

function showSoloSetup() {
  currentScreen = 'solo';
  const lobbyDiv = document.getElementById('lobby');
  lobbyDiv.innerHTML = `
    <h1>Solo Play</h1>
    <div id="soloSetup">
      <div class="solo-info">
        <p><strong>Solo Mode</strong></p>
        <p>Control your paddle and survive as long as possible!</p>
        <p>Try to get the highest score before running out of lives.</p>
      </div>
      <input id="playerName" type="text" placeholder="Enter your name" maxlength="20" />
      <button id="startSoloBtn" class="menu-btn solo-btn">Start Solo Game</button>
      <button id="backBtn" class="menu-btn">Back</button>
    </div>
  `;

  document.getElementById('startSoloBtn').onclick = () => {
    const playerName = document.getElementById('playerName').value.trim();

    if (!playerName) {
      alert('Please enter your name');
      return;
    }

    // Ensure lobby hides multiplayer-only invite UI.
    setRoomContext({ roomName: 'Solo Game', isSoloMode: true });

    // Create a solo room with isSoloMode flag
    send('create_room', { playerName, roomName: 'Solo Game', isSoloMode: true });
  };

  document.getElementById('backBtn').onclick = renderModeSelection;
}

function renderRoomMenu() {
  currentScreen = 'menu';
  setRoomContext({ isSoloMode: false });
  const lobbyDiv = document.getElementById('lobby');
  lobbyDiv.innerHTML = `
    <h1>Multiplayer</h1>
    <div id="roomMenu">
      <button id="createRoomBtn" class="menu-btn">Create Room</button>
      <button id="joinRoomBtn" class="menu-btn">Join Room</button>
      <button id="refreshRoomsBtn" class="menu-btn">Browse Rooms</button>
      <button id="backBtn" class="menu-btn">Back</button>
    </div>
    <div id="roomContent"></div>
  `;

  document.getElementById('createRoomBtn').onclick = showCreateRoom;
  document.getElementById('joinRoomBtn').onclick = showJoinRoom;
  document.getElementById('refreshRoomsBtn').onclick = showBrowseRooms;
  document.getElementById('backBtn').onclick = renderModeSelection;
}

function showCreateRoom() {
  currentScreen = 'create';
  setRoomContext({ isSoloMode: false });
  const content = document.getElementById('roomContent');
  content.innerHTML = `
    <h2>Create Room</h2>
    <input id="playerName" type="text" placeholder="Enter your name" maxlength="20" />
    <input id="roomName" type="text" placeholder="Room name (optional)" maxlength="30" />
    <button id="createBtn">Create Room</button>
  `;

  document.getElementById('createBtn').onclick = () => {
    const playerName = document.getElementById('playerName').value.trim();
    const roomName = document.getElementById('roomName').value.trim();

    lastEnteredRoomName = roomName;

    if (!playerName) {
      alert('Please enter your name');
      return;
    }

    // Prevent double-submit (which can cause `create_room` to be sent again after join).
    const btn = document.getElementById('createBtn');
    if (btn) {
      btn.disabled = true;
      btn.textContent = 'Creating...';
    }

    send('create_room', { playerName, roomName });
  };

  // Use the existing Multiplayer menu Back button to go back one step.
  const backBtn = document.getElementById('backBtn');
  if (backBtn) backBtn.onclick = renderRoomMenu;
}

function showJoinRoom() {
  currentScreen = 'join';
  setRoomContext({ isSoloMode: false });
  const content = document.getElementById('roomContent');
  content.innerHTML = `
    <h2>Join Room</h2>
    <input id="playerName" type="text" placeholder="Enter your name" maxlength="20" />
    <input id="roomCode" type="text" placeholder="Enter room code (e.g. ABC123)" maxlength="6" style="text-transform: uppercase" />
    <button id="joinBtn">Join Room</button>
  `;

  document.getElementById('joinBtn').onclick = () => {
    const playerName = document.getElementById('playerName').value.trim();
    const roomId = document.getElementById('roomCode').value.trim().toUpperCase();

    if (!playerName) {
      alert('Please enter your name');
      return;
    }

    if (!roomId) {
      alert('Please enter room code');
      return;
    }

    // Prevent double-submit.
    const btn = document.getElementById('joinBtn');
    if (btn) {
      btn.disabled = true;
      btn.textContent = 'Joining...';
    }

    send('join_room', { playerName, roomId });
  };

  // Use the existing Multiplayer menu Back button to go back one step.
  const backBtn = document.getElementById('backBtn');
  if (backBtn) backBtn.onclick = renderRoomMenu;
}

export function showJoinRoomPrefilled(roomId) {
  // Ensure lobby is visible
  hideAllScreens();
  document.getElementById('lobby').hidden = false;

  currentScreen = 'join';
  setRoomContext({ isSoloMode: false });
  const lobbyDiv = document.getElementById('lobby');
  lobbyDiv.innerHTML = `
    <h1>Join Room</h1>
    <div id="roomContent">
      <h2>Enter your name</h2>
      <input id="playerName" type="text" placeholder="Enter your name" maxlength="20" />
      <h3>Room code</h3>
      <input id="roomCode" type="text" placeholder="ABC123" maxlength="6" style="text-transform: uppercase" value="${String(roomId || '').toUpperCase()}" />
      <button id="joinBtn" class="menu-btn">Join Room</button>
      <button id="backBtn" class="menu-btn">Back</button>
    </div>
  `;

  document.getElementById('joinBtn').onclick = () => {
    enable();
    const playerName = document.getElementById('playerName').value.trim();
    const roomIdValue = document.getElementById('roomCode').value.trim().toUpperCase();

    if (!playerName) {
      alert('Please enter your name');
      return;
    }

    if (!roomIdValue) {
      alert('Please enter room code');
      return;
    }

    send('join_room', { playerName, roomId: roomIdValue });
  };

  document.getElementById('backBtn').onclick = renderModeSelection;
}

function showBrowseRooms() {
  currentScreen = 'browse';
  const content = document.getElementById('roomContent');
  content.innerHTML = `
    <h2>Available Rooms</h2>
    <div id="roomsList">Loading...</div>
    <input id="playerName" type="text" placeholder="Enter your name" maxlength="20" />
  `;

  // Request room list
  send('list_rooms', {});

  // Use the existing Multiplayer menu Back button to go back one step.
  const backBtn = document.getElementById('backBtn');
  if (backBtn) backBtn.onclick = renderRoomMenu;
}

export function handleRoomList(rooms) {
  if (currentScreen !== 'browse') return;

  const roomsList = document.getElementById('roomsList');

  if (!rooms || rooms.length === 0) {
    roomsList.innerHTML = '<p>No rooms available. Create one!</p>';
    return;
  }

  roomsList.innerHTML = rooms.map(room => `
    <div class="room-item">
      <div class="room-info">
        <strong>${room.roomName}</strong>
        <span>${room.playerCount}/${room.maxPlayers} players</span>
      </div>
      <button class="join-room-btn" data-room-id="${room.roomId}">Join (${room.roomId})</button>
    </div>
  `).join('');

  // Add click handlers for join buttons
  document.querySelectorAll('.join-room-btn').forEach(btn => {
    btn.onclick = () => {
      const playerName = document.getElementById('playerName').value.trim();
      const roomId = btn.getAttribute('data-room-id');

      if (!playerName) {
        alert('Please enter your name');
        return;
      }

      send('join_room', { playerName, roomId });
    };
  });
}

export function handleRoomCreated(data) {
  console.log('Room created:', data);
  const roomId = data?.roomId ? String(data.roomId).toUpperCase() : null;
  if (roomId) {
    if (currentScreen === 'solo') {
      setRoomContext({ roomId, roomName: 'Solo Game', isSoloMode: true });
    } else {
      const friendlyName = lastEnteredRoomName || "";
      setRoomContext({ roomId, roomName: friendlyName, isSoloMode: false });
    }
    // Lobby UI renders off lobby_update; rerender once we know roomId.
    rerenderLobby();
  }
}

export function handleRoomJoined(data) {
  console.log('Room joined:', data);
  const roomId = data?.roomId ? String(data.roomId).toUpperCase() : null;
  if (roomId) {
    setRoomContext({ roomId, isSoloMode: false });
    rerenderLobby();
  }
}

export function handleRoomError(error) {
  const createBtn = document.getElementById('createBtn');
  if (createBtn && createBtn.disabled) {
    createBtn.disabled = false;
    createBtn.textContent = 'Create Room';
  }

  const joinBtn = document.getElementById('joinBtn');
  if (joinBtn && joinBtn.disabled) {
    joinBtn.disabled = false;
    joinBtn.textContent = 'Join Room';
  }

  alert(`Error: ${error.message}`);
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}
