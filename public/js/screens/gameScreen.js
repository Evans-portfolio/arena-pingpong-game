import { startGameLoop } from '../systems/gameLoop.js';
import { initInput } from '../systems/inputSystem.js';

export function showGameScreen() {
  startGameLoop();
  initInput();
}
