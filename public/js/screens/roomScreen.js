/**
 * Room Screen - Create or Join Room
 */

import { send } from '../network/socketClient.js';

let currentScreen = 'menu'; // 'menu', 'create', 'join'

export function showRoomScreen() {
  console.log('[RoomScreen] Showing room screen...');
  hideAllScreens();
  document.getElementById('lobby').hidden = false;

  renderRoomMenu();
  console.log('[RoomScreen] Room screen rendered');
}

function hideAllScreens() {
  document.getElementById('lobby').hidden = true;
  document.getElementById('game').hidden = true;
}

function renderRoomMenu() {
  const lobbyDiv = document.getElementById('lobby');
  lobbyDiv.innerHTML = `
    <h1>4-Player Pong</h1>
    <div id="roomMenu">
      <button id="createRoomBtn" class="menu-btn">Create Room</button>
      <button id="joinRoomBtn" class="menu-btn">Join Room</button>
      <button id="refreshRoomsBtn" class="menu-btn">Browse Rooms</button>
    </div>
    <div id="roomContent"></div>
  `;

  document.getElementById('createRoomBtn').onclick = showCreateRoom;
  document.getElementById('joinRoomBtn').onclick = showJoinRoom;
  document.getElementById('refreshRoomsBtn').onclick = showBrowseRooms;
}

function showCreateRoom() {
  currentScreen = 'create';
  const content = document.getElementById('roomContent');
  content.innerHTML = `
    <h2>Create Room</h2>
    <input id="playerName" type="text" placeholder="Enter your name" maxlength="20" />
    <input id="roomName" type="text" placeholder="Room name (optional)" maxlength="30" />
    <button id="createBtn">Create Room</button>
    <button id="backBtn">Back</button>
  `;

  document.getElementById('createBtn').onclick = () => {
    const playerName = document.getElementById('playerName').value.trim();
    const roomName = document.getElementById('roomName').value.trim();

    if (!playerName) {
      alert('Please enter your name');
      return;
    }

    send('create_room', { playerName, roomName });
  };

  document.getElementById('backBtn').onclick = renderRoomMenu;
}

function showJoinRoom() {
  currentScreen = 'join';
  const content = document.getElementById('roomContent');
  content.innerHTML = `
    <h2>Join Room</h2>
    <input id="playerName" type="text" placeholder="Enter your name" maxlength="20" />
    <input id="roomCode" type="text" placeholder="Enter room code" maxlength="6" style="text-transform: uppercase" />
    <button id="joinBtn">Join Room</button>
    <button id="backBtn">Back</button>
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

    send('join_room', { playerName, roomId });
  };

  document.getElementById('backBtn').onclick = renderRoomMenu;
}

function showBrowseRooms() {
  currentScreen = 'browse';
  const content = document.getElementById('roomContent');
  content.innerHTML = `
    <h2>Available Rooms</h2>
    <div id="roomsList">Loading...</div>
    <input id="playerName" type="text" placeholder="Enter your name" maxlength="20" />
    <button id="backBtn">Back</button>
  `;

  // Request room list
  send('list_rooms', {});

  document.getElementById('backBtn').onclick = renderRoomMenu;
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
  // The lobby screen will be shown when we receive lobby_update
}

export function handleRoomJoined(data) {
  console.log('Room joined:', data);
  // The lobby screen will be shown when we receive lobby_update
}

export function handleRoomError(error) {
  alert(`Error: ${error.message}`);
}
