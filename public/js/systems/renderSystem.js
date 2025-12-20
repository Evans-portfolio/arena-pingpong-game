const ball = document.getElementById('ball');

const paddles = {
  left: document.querySelector('.paddle.left'),
  right: document.querySelector('.paddle.right'),
  top: document.querySelector('.paddle.top'),
  bottom: document.querySelector('.paddle.bottom')
};

export function render(state) {
  renderBall(state.ball);
  renderPaddles(state.paddles);
  renderHUD(state);
}

function renderBall(ballState) {
  ball.style.width = `${ballState.size}px`;
  ball.style.height = `${ballState.size}px`;
  ball.style.transform =
    `translate3d(${ballState.x}px, ${ballState.y}px, 0)`;
}

function renderPaddles(paddleStates) {
  Object.entries(paddleStates).forEach(([side, p]) => {
    const el = paddles[side];
    if (!el) return;

    el.hidden = false;
    el.style.width = `${p.width}px`;
    el.style.height = `${p.height}px`;
    el.style.transform = `translate3d(${p.x}px, ${p.y}px, 0)`;
  });
}

function renderHUD(state) {
  document.getElementById('timer').textContent = formatTime(state.timer);

  const scores = Object.entries(state.scores)
    .map(([s, v]) => `${s}: ${v}`)
    .join(' | ');
  document.getElementById('scores').textContent = scores;
}

function formatTime(seconds) {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60).toString().padStart(2, '0');
  return `${m}:${s}`;
}
