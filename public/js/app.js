import { connectSocket } from './network/socketClient.js';
import { initStateSync } from './network/stateSync.js';

import { showJoinScreen } from './screens/joinScreen.js';
import { showLobbyScreen } from './screens/lobbyScreen.js';
import { showGameScreen } from './screens/gameScreen.js';
import { showEndScreen } from './screens/endScreen.js';

let socket;

export function startApp() {
  socket = connectSocket(handleMessage);
  initStateSync();

  showJoinScreen(socket);
}

function handleMessage(msg) {
  switch (msg.type) {
    case 'lobby_update':
      showLobbyScreen(msg);
      break;

    case 'game_started':
      showGameScreen(socket, msg);
      break;

    case 'game_ended':
      showEndScreen(msg);
      break;
  }
}

startApp();
