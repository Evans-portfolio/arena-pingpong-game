let latestGameState = null;
let stateCount = 0;

export function initStateSync() {
  document.addEventListener('server-message', e => {
    if (e.detail.type === 'game_state') {
      latestGameState = e.detail.payload;
      stateCount++;
      // Log every 60 states (once per second)
      if (stateCount % 60 === 0) {
        console.log(`[StateSync] Received ${stateCount} states. Latest ball:`, latestGameState?.ball);
      }
    }
  });
}

export function getGameState() {
  return latestGameState;
}
