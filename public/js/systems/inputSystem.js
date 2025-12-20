import { send } from '../network/socketClient.js';

const activeKeys = new Set();

export function initInput() {
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
}

function onKeyDown(e) {
  if (activeKeys.has(e.code)) return;
  activeKeys.add(e.code);

  const action = mapKey(e.code);
  if (action) {
    send('input', {
      action,
      timestamp: performance.now()
    });
  }
}

function onKeyUp() {
  activeKeys.clear();
  send('input', {
    action: 'stop',
    timestamp: performance.now()
  });
}

function mapKey(code) {
  if (code === 'ArrowUp' || code === 'KeyW') return 'move_up';
  if (code === 'ArrowDown' || code === 'KeyS') return 'move_down';
  if (code === 'ArrowLeft' || code === 'KeyA') return 'move_left';
  if (code === 'ArrowRight' || code === 'KeyD') return 'move_right';
  return null;
}
