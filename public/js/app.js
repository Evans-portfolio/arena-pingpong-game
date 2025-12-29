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

startApp();
