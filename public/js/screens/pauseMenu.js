/**
 * Pause Menu System
 * Handles pause overlay, ESC key, and toast notifications
 */

import { send } from '../network/socketClient.js';

let currentPauserId = null;
let currentPlayerId = null;

/**
 * Initialize pause menu system
 */
export function initPauseMenu(playerId) {
  currentPlayerId = playerId;
  
  // Ensure pause menu is hidden initially
  const pauseMenu = document.getElementById('pauseMenu');
  if (pauseMenu) {
    pauseMenu.hidden = true;
  }
  
  // ESC key handler
  document.addEventListener('keydown', handleEscKey);
  
  // Menu button handlers
  const resumeBtn = document.getElementById('resumeMenuBtn');
  const quitBtn = document.getElementById('quitMenuBtn');
  
  if (resumeBtn) {
    resumeBtn.onclick = () => {
      console.log('[PauseMenu] Resume clicked');
      send('resume_game');
    };
  }
  
  if (quitBtn) {
    quitBtn.onclick = () => {
      if (confirm("Are you sure you want to quit? You will lose all your lives.")) {
        console.log('[PauseMenu] Quit clicked');
        send('quit_game');
        hidePauseMenu();
      }
    };
  }
}

/**
 * Handle ESC key press
 */
function handleEscKey(e) {
  if (e.key === 'Escape') {
    // Only send pause if game is running (not already paused)
    const pauseMenu = document.getElementById('pauseMenu');
    if (pauseMenu && pauseMenu.hidden) {
      console.log('[PauseMenu] ESC pressed - requesting pause');
      send('pause_game');
    }
  }
}

/**
 * Show pause menu
 */
export function showPauseMenu(pausedBy, pausedById) {
  console.log('[PauseMenu] showPauseMenu called with:', { pausedBy, pausedById });
  console.trace('[PauseMenu] Stack trace');
  
  // Validate inputs
  if (!pausedById) {
    console.error('[PauseMenu] Cannot show menu - no pausedById provided');
    return;
  }
  
  currentPauserId = pausedById;
  
  const pauseMenu = document.getElementById('pauseMenu');
  const pauserName = document.getElementById('pauserName');
  const resumeBtn = document.getElementById('resumeMenuBtn');
  const pauseHint = document.getElementById('pauseHint');
  
  if (!pauseMenu) {
    console.error('[PauseMenu] pauseMenu element not found');
    return;
  }
  
  // Update pauser name
  if (pauserName) {
    pauserName.textContent = pausedBy;
  }
  
  // Enable/disable resume button based on who paused
  const canResume = pausedById === currentPlayerId;
  if (resumeBtn) {
    resumeBtn.disabled = !canResume;
  }
  
  // Update hint text
  if (pauseHint) {
    if (canResume) {
      pauseHint.textContent = 'You can resume the game';
    } else {
      pauseHint.textContent = `Only ${pausedBy} can resume`;
    }
  }
  
  pauseMenu.hidden = false;
}

/**
 * Hide pause menu
 */
export function hidePauseMenu() {
  console.log('[PauseMenu] Hiding menu');
  
  const pauseMenu = document.getElementById('pauseMenu');
  if (pauseMenu) {
    pauseMenu.hidden = true;
  }
  
  currentPauserId = null;
}

/**
 * Show toast notification
 */
export function showToast(icon, message, duration = 3000) {
  const container = document.getElementById('toastContainer');
  if (!container) return;
  
  // Create toast element
  const toast = document.createElement('div');
  toast.className = 'toast';
  
  const iconSpan = document.createElement('span');
  iconSpan.className = 'toast-icon';
  iconSpan.textContent = icon;
  
  const messageSpan = document.createElement('div');
  messageSpan.className = 'toast-message';
  messageSpan.innerHTML = message;
  
  toast.appendChild(iconSpan);
  toast.appendChild(messageSpan);
  container.appendChild(toast);
  
  // Auto-remove after duration
  setTimeout(() => {
    toast.classList.add('hiding');
    setTimeout(() => {
      if (toast.parentNode) {
        toast.parentNode.removeChild(toast);
      }
    }, 300); // Match animation duration
  }, duration);
}
