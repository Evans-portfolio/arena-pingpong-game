/**
 * Render System - DOM-based rendering using hardware acceleration
 */
import powerUpRenderer from './powerUpRenderer.js';
import shieldEffectRenderer from './shieldEffectRenderer.js';

const ball = document.getElementById('ball');
const paddles = {
  left: document.querySelector('.paddle.left'),
  right: document.querySelector('.paddle.right'),
  top: document.querySelector('.paddle.top'),
  bottom: document.querySelector('.paddle.bottom')
};

// Original paddle colors and glow effects for each side [cite: 456-457]
const paddleColors = {
  left: 'linear-gradient(90deg, #00ff00, #00cc00)',   // Green
  right: 'linear-gradient(90deg, #ff0000, #cc0000)',  // Red
  top: 'linear-gradient(180deg, #0066ff, #0044cc)',   // Blue
  bottom: 'linear-gradient(180deg, #ffaa00, #cc8800)' // Orange
};

const paddleGlow = {
  left: '0 0 20px rgba(0, 255, 0, 0.8), 0 0 40px rgba(0, 255, 0, 0.4)',
  right: '0 0 20px rgba(255, 0, 0, 0.8), 0 0 40px rgba(255, 0, 0, 0.4)',
  top: '0 0 20px rgba(0, 102, 255, 0.8), 0 0 40px rgba(0, 102, 255, 0.4)',
  bottom: '0 0 20px rgba(255, 170, 0, 0.8), 0 0 40px rgba(255, 170, 0, 0.4)'
};

let playerNames = {};

export function setPlayerNames(names) {
  playerNames = names || {};
  console.log('[RenderSystem] Player names updated:', playerNames);
}

export function render(state) {
  if (!state) return;

  if (state.ball) renderBall(state.ball);
  if (state.paddles) renderPaddles(state.paddles);
  if (state.powerUps) powerUpRenderer.update(state.powerUps);
  if (state.shields) shieldEffectRenderer.update(state.shields);
  renderHUD(state);
}

function renderBall(ballState) {
  if (!ballState) return;

  ball.style.width = `${ballState.size}px`;
  ball.style.height = `${ballState.size}px`;

  // Physics uses center coordinates, but DOM uses top-left.
  // We must subtract half the size to center the visual ball.
  const visualX = ballState.x - (ballState.size / 2);
  const visualY = ballState.y - (ballState.size / 2);

  // MANDATORY: Use translate3d for 60 FPS hardware acceleration [cite: 460]
  ball.style.transform = `translate3d(${visualX}px, ${visualY}px, 0)`;
}

function renderPaddles(paddleStates) {
  if (!paddleStates) return;

  // Hide all paddles first
  Object.values(paddles).forEach(el => {
    if (el) el.hidden = true;
  });

  // Show and position active paddles
  Object.entries(paddleStates).forEach(([side, p]) => {
    const el = paddles[side];
    if (!el || !p) return;

    el.hidden = false;
    el.style.width = `${p.width}px`;
    el.style.height = `${p.height}px`;

    // MANDATORY: translate3d ensures smooth, jank-free movement [cite: 464]
    el.style.transform = `translate3d(${p.x}px, ${p.y}px, 0)`;

    // Keep original visual styling
    el.style.background = paddleColors[side] || 'linear-gradient(#ccc, #999)';
    el.style.boxShadow = paddleGlow[side] || '0 0 10px rgba(255, 255, 255, 0.5)';
  });
}

function renderHUD(state) {
  const timerEl = document.getElementById('timer');
  const scoresEl = document.getElementById('scores');

  if (timerEl && state.timer !== undefined) {
    const adjustedTime = state.timer < 3 ? 0 : state.timer - 3; // Adjust for 3-second countdown [cite: 1097]
    timerEl.textContent = formatTime(adjustedTime);
  }

  if (scoresEl) {
    if (state.lives && state.scores) {
      // Map side names to specific CSS colors to match paddles exactly
      const sideColors = {
        left: '#00ff00',   // Green
        right: '#ff0000',  // Red
        top: '#0066ff',    // Blue
        bottom: '#ffaa00' // Orange
      };

      scoresEl.innerHTML = ''; // Clear previous text

      const playerKeys = Object.keys(state.lives);
      const playerCount = playerKeys.length;

      // Define standard order for grid: Left, Right, Top, Bottom
      const order = ['left', 'right', 'top', 'bottom'];
      playerKeys.sort((a, b) => order.indexOf(a) - order.indexOf(b));

      if (playerCount > 2) {
        scoresEl.classList.add('grid-mode');
      } else {
        scoresEl.classList.remove('grid-mode');
      }

      playerKeys.forEach((side, index) => {
        const lives = state.lives[side] || 0;
        const score = state.scores[side] || 0;
        const color = sideColors[side] || '#ffffff';
        const maxLives = 5; // From config.INITIAL_LIVES

        // Create lives dots
        let livesDots = '';
        for (let i = 0; i < maxLives; i++) {
          if (i < lives) {
            livesDots += '●';
          } else {
            livesDots += '○';
          }
        }

        // Use name if available, otherwise just Side
        const name = playerNames[side] ? playerNames[side] : side.toUpperCase();
        const sideName = side.toUpperCase();

        let label = name;
        if (name !== sideName) {
          label = `${name} (${sideName})`;
        }

        // Create container
        const container = document.createElement('span');
        container.className = 'player-stats';

        // Add separator only if NOT in grid mode
        if (playerCount <= 2 && index > 0) {
          const separator = document.createElement('span');
          separator.textContent = ' | ';
          separator.style.margin = '0 10px';
          separator.style.color = '#555';
          scoresEl.appendChild(separator);
        }

        // Create dot
        const dot = document.createElement('span');
        dot.className = 'player-dot';
        dot.style.backgroundColor = color;
        dot.style.color = color; // For box-shadow

        // Create text with dots indicator
        const text = document.createTextNode(`${label}: ${livesDots} (${score}pts)`);

        container.appendChild(dot);
        container.appendChild(text);
        scoresEl.appendChild(container);
      });
    }
  }
}

function formatTime(seconds) {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60).toString().padStart(2, '0');
  return `${m}:${s}`;
}
