import { getGameState } from '../network/stateSync.js';
import { render } from './renderSystem.js';
import { FpsCounter } from '../utils/fpsCounter.js';

let running = false;
const fpsCounter = new FpsCounter();

export function startGameLoop() {
  if (running) return;
  running = true;

  function loop() {
    const state = getGameState();
    if (state) render(state);

    fpsCounter.update();

    requestAnimationFrame(loop);
  }

  requestAnimationFrame(loop);
}
