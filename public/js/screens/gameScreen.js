/**
 * Game Screen - Handles the transition to gameplay and menu controls
 */
import { startGameLoop } from '../systems/gameLoop.js';
import { initInput } from '../systems/inputSystem.js';
import { send } from '../network/socketClient.js';

export function showGameScreen() {
  console.log('[GameScreen] Transitioning to game view');
  
  // Hide lobby, show game 
  document.getElementById('lobby').hidden = true;
  document.getElementById('game').hidden = false;
  
  // Initialize core systems [cite: 346]
  startGameLoop();
  initInput();

  // MANDATORY: Setup Menu Controls (Pause, Resume, Quit)
  // These allow the host to control the game state [cite: 827-829, 844-846]
  const pauseBtn = document.getElementById('pauseBtn');
  const resumeBtn = document.getElementById('resumeBtn');
  const quitBtn = document.getElementById('quitBtn');

  // Assign handlers with safety checks to ensure elements exist in the DOM
  if (pauseBtn) {
    pauseBtn.onclick = () => {
      console.log('[GameScreen] Sending Pause request');
      send('pause_game');
    };
  }
  
  if (resumeBtn) {
    resumeBtn.onclick = () => {
      console.log('[GameScreen] Sending Resume request');
      send('resume_game');
    };
  }

  if (quitBtn) {
    quitBtn.onclick = () => {
      // Adding a confirmation makes the "Quit" action safer for the host
      if (confirm("Are you sure you want to quit the match?")) {
        console.log('[GameScreen] Sending Quit request');
        send('quit_game');
      }
    };
  }
}