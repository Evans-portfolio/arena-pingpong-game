/**
 * UI System - Status overlays and messages
 */

import { play } from './audioSystem.js';

export function showOverlay(text, isCountdown = false) {
  const overlay = document.getElementById('overlay');
  const overlayText = document.getElementById('overlayText');
  overlay.hidden = false;
  
  // Requirement: Display name of player who paused/resumed [cite: 79]
  overlayText.textContent = text;
  
  // Style for the 3-second countdown [cite: 1154]
  if (isCountdown) {
    overlayText.style.fontSize = '8em';
    overlayText.style.color = 'var(--secondary-color)';
  } else {
    overlayText.style.fontSize = '3em';
    overlayText.style.color = 'var(--primary-color)';
  }
}

export function hideOverlay() {
  document.getElementById('overlay').hidden = true;
}

document.addEventListener('server-message', e => {
  const msg = e.detail;

  // Requirement: Show who paused the game [cite: 79]
  if (msg.type === 'game_paused') {
    showOverlay(`PAUSED BY ${msg.payload.pausedBy.toUpperCase()}`);
  }

  if (msg.type === 'game_resumed') {
    hideOverlay();
  }
  
  // Logic for the 3-second visible countdown [cite: 1154, 1097]
  if (msg.type === 'game_started') {
    let count = msg.payload.countdown;
    const interval = setInterval(() => {
      if (count > 0) {
        showOverlay(count.toString(), true);
        play('countdown'); // Play countdown beep
        count--;
      } else {
        showOverlay("GO!", true);
        play('countdown'); // Final beep
        setTimeout(hideOverlay, 500);
        clearInterval(interval);
      }
    }, 1000);
  }
});