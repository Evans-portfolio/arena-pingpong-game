import { startGameLoop } from '../systems/gameLoop.js';
import { initInput } from '../systems/inputSystem.js';

export function showGameScreen() {
  // Hide lobby, show game
  document.getElementById('lobby').hidden = true;
  document.getElementById('game').hidden = false;
  
  startGameLoop();
  initInput();
}
