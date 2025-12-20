import { send } from '../network/socketClient.js';

export function showJoinScreen() {
  document.getElementById('joinBtn').onclick = () => {
    const name = document.getElementById('playerName').value.trim();
    if (!name) return;
    send('join', { playerName: name });
  };
}
