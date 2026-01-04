import { send } from '../network/socketClient.js';
import { play } from './audioSystem.js';

const activeKeys = new Set();
let currentAction = null; // Track current movement action to avoid spamming

export function initInput() {
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
}

function onKeyDown(e) {
  if (activeKeys.has(e.code)) return;
  activeKeys.add(e.code);

  if (mapKey(e.code) === 'dash') {
    console.log('[Input] Triggering Dash');
    play('dash'); // Play dash sound
    send('input', { action: 'dash', timestamp: performance.now() });
    currentAction = 'dash';

    // This ensures server registers Dash, then immediately gets movement to update velocity
    setTimeout(() => {
      currentAction = null; // Force update
      updateInput();
    }, 50);
    return;
  }

  updateInput();
}

function onKeyUp(e) {
  activeKeys.delete(e.code);
  updateInput();
}

function updateInput() {
  // Determine dominant movement action
  let moveAction = null;
  for (const key of activeKeys) {
    const mapped = mapKey(key);
    if (mapped && mapped !== 'dash') {
      moveAction = mapped;
      break; // Take first valid movement
    }
  }

  // Handle Dash Trigger
  // We handle Dash separately in onKeyDown usually, but here we just check state.
  // Actually, to fix the "Dash blocks velocity update" bug, we need to ensure 
  // we don't stay in 'dash' state on the server.
  // We rely on onKeyDown('Space') logic below to send the trigger.
  // Here in updateInput, we just want to ensure we are sending movement or stop.

  if (moveAction) {
    if (currentAction !== moveAction) {
      console.log('[Input] Sending movement:', moveAction);
      send('input', { action: moveAction, timestamp: performance.now() });
      currentAction = moveAction;
    }
  } else {
    // Only stop if we were consistently doing something else (or Dash)
    if (currentAction !== 'stop') {
      console.log('[Input] Sending stop');
      send('input', { action: 'stop', timestamp: performance.now() });
      currentAction = 'stop';
    }
  }
}

// Override mapKey to remove Dash from "movement state" logic if handling separately
// But actually, let's keep mapKey as is and just check specific keys in updateInput.


function mapKey(code) {
  if (code === 'ArrowUp' || code === 'KeyW') return 'move_up';
  if (code === 'ArrowDown' || code === 'KeyS') return 'move_down';
  if (code === 'ArrowLeft' || code === 'KeyA') return 'move_left';
  if (code === 'ArrowRight' || code === 'KeyD') return 'move_right';
  if (code === 'Space') return 'dash';
  return null;
}
