export function showEndScreen(data) {
  const screen = document.getElementById('endScreen');
  screen.hidden = false;
  screen.textContent = `Winner: ${data.winner ?? 'Draw'}`;
}
