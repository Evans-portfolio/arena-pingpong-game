const ball = document.getElementById('ball');

const paddles = {
  left: document.querySelector('.paddle.left'),
  right: document.querySelector('.paddle.right'),
  top: document.querySelector('.paddle.top'),
  bottom: document.querySelector('.paddle.bottom')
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
  ball.style.transform =
    `translate3d(${ballState.x}px, ${ballState.y}px, 0)`;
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
    el.style.transform = `translate3d(${p.x}px, ${p.y}px, 0)`;
  });
}

function renderHUD(state) {
  const timerEl = document.getElementById('timer');
  const scoresEl = document.getElementById('scores');

  if (timerEl && state.timer !== undefined) {
    timerEl.textContent = formatTime(state.timer);
  }

  if (scoresEl && state.scores) {
    const scores = Object.entries(state.scores)
      .map(([s, v]) => `${s}: ${v}`)
      .join(' | ');
    scoresEl.textContent = scores;
  }
}

function formatTime(seconds) {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60).toString().padStart(2, '0');
  return `${m}:${s}`;
}
