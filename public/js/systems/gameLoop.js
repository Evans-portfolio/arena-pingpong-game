import { getGameState } from '../network/stateSync.js';
import { render } from './renderSystem.js';

let running = false;

export function startGameLoop() {
  if (running) return;
  running = true;

  function loop() {
    const state = getGameState();
    if (state) render(state);
    requestAnimationFrame(loop);
  }

  requestAnimationFrame(loop);
}
