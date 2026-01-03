/**
 * Render System - DOM-based rendering using hardware acceleration
 */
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

export function render(state) {
  if (!state) return;

  if (state.ball) renderBall(state.ball);
  if (state.paddles) renderPaddles(state.paddles);
  renderHUD(state);
}

function renderBall(ballState) {
  if (!ballState) return;

  ball.style.width = `${ballState.size}px`;
  ball.style.height = `${ballState.size}px`;
  
  // MANDATORY: Use translate3d for 60 FPS hardware acceleration [cite: 460]
  ball.style.transform = `translate3d(${ballState.x}px, ${ballState.y}px, 0)`;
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
    const playerStats = [];
    if (state.lives && state.scores) {
      const sideEmojis = {
        left: '🟢',
        right: '🔴',
        top: '🔵',
        bottom: '🟠'
      };

      Object.keys(state.lives).forEach(side => {
        const lives = state.lives[side] || 0;
        const score = state.scores[side] || 0;
        const emoji = sideEmojis[side] || '⚪';
        const heartIcons = '❤️'.repeat(lives);

        // Display scores and lives in real-time as required [cite: 469]
        playerStats.push(`${emoji} ${side.toUpperCase()}: ${heartIcons} (${score}pts)`);
      });
    }
    scoresEl.textContent = playerStats.join(' | ');
  }
}

function formatTime(seconds) {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60).toString().padStart(2, '0');
  return `${m}:${s}`;
}
