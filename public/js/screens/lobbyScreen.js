import { send } from '../network/socketClient.js';

export function showLobbyScreen(data) {
  document.getElementById('startGameBtn').onclick = () => {
    send('start_game');
  };
}
