/**
 * Game Screen - Handles the transition to gameplay and menu controls
 */
import { startGameLoop } from '../systems/gameLoop.js';
import { initInput } from '../systems/inputSystem.js';
import { send } from '../network/socketClient.js';
import { initPauseMenu } from './pauseMenu.js';
import powerUpRenderer from '../systems/powerUpRenderer.js';

import { setPlayerNames } from '../systems/renderSystem.js';

export function showGameScreen(socket, msg) {
  console.log('[GameScreen] Transitioning to game view', msg);

  if (msg && msg.payload && msg.payload.players) {
    setPlayerNames(msg.payload.players);
  }

  // Hide lobby, show game 
  document.getElementById('lobby').hidden = true;
  document.getElementById('game').hidden = false;

  // Ensure pause menu is hidden on game start
  const pauseMenu = document.getElementById('pauseMenu');
  if (pauseMenu) {
    pauseMenu.hidden = true;
  }

  // Initialize core systems
  startGameLoop();
  initInput();
  
  // Initialize power-up renderer
  const arenaElement = document.getElementById('arena');
  if (arenaElement) {
    powerUpRenderer.initialize(arenaElement);
  }

  // Initialize pause menu system with current player ID
  let currentPlayerId = null;
  try {
    currentPlayerId = sessionStorage.getItem('currentPlayerId');
  } catch {
    // ignore
  }
  if (!currentPlayerId) {
    // Backward-compat fallback (older builds stored this in localStorage)
    try {
      currentPlayerId = localStorage.getItem('currentPlayerId');
    } catch {
      // ignore
    }
  }
  initPauseMenu(currentPlayerId);

  // Setup old menu controls (kept for compatibility)
  const pauseBtn = document.getElementById('pauseBtn');
  const resumeBtn = document.getElementById('resumeBtn');
  const quitBtn = document.getElementById('quitBtn');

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
      if (confirm("Are you sure you want to quit the match?")) {
        console.log('[GameScreen] Sending Quit request');
        send('quit_game');
      }
    };
  }
}