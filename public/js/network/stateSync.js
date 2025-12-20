let latestGameState = null;

export function initStateSync() {
  document.addEventListener('server-message', e => {
    if (e.detail.type === 'game_state') {
      latestGameState = e.detail;
    }
  });
}

export function getGameState() {
  return latestGameState;
}
