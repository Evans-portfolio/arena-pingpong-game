export function showOverlay(text) {
  const overlay = document.getElementById('overlay');
  overlay.hidden = false;
  overlay.textContent = text;
}

export function hideOverlay() {
  document.getElementById('overlay').hidden = true;
}

document.addEventListener('server-message', e => {
  const msg = e.detail;

  if (msg.type === 'game_paused') {
    showOverlay(`Paused by ${msg.pausedBy}`);
  }

  if (msg.type === 'game_resumed') {
    hideOverlay();
  }
});
