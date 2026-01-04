import { send } from '../network/socketClient.js';

export function showEndScreen(data) {
  console.log('[EndScreen] Showing end screen with data:', data);

  // Hide game, show end screen
  document.getElementById('game').hidden = true;
  const endScreen = document.getElementById('endScreen');
  endScreen.hidden = false;

  // Display winner
  const winnerDisplay = document.getElementById('winnerDisplay');
  const winnerData = data.payload?.winner || data.winner;
  const winnerName = winnerData?.username || winnerData?.name || null;

  if (winnerName) {
    winnerDisplay.innerHTML = `
      <div class="winner-announcement">
        <div class="trophy-icon">🏆</div>
        <div class="winner-text">${winnerName} Wins!</div>
      </div>
    `;
  } else {
    winnerDisplay.innerHTML = `
      <div class="winner-announcement">
        <div class="trophy-icon">🤝</div>
        <div class="winner-text">It's a Draw!</div>
      </div>
    `;
  }

  // Display final scores
  const finalScores = document.getElementById('finalScores');
  const players = data.payload?.finalScores || data.finalScores || [];

  if (players.length > 0) {
    // Sort players by score (highest first)
    const sortedPlayers = [...players].sort((a, b) => (b.score || 0) - (a.score || 0));

    const scoresHTML = sortedPlayers.map((player, index) => {
      const medal = index === 0 ? '🥇' : index === 1 ? '🥈' : index === 2 ? '🥉' : '';
      const playerName = player.username || player.name;
      const isWinner = playerName === winnerName;

      return `
        <div class="player-score ${isWinner ? 'winner-highlight' : ''}">
          <span class="player-rank">${medal || `#${index + 1}`}</span>
          <span class="player-name">${playerName}</span>
          <span class="player-final-score">${player.score || 0}</span>
        </div>
      `;
    }).join('');

    finalScores.innerHTML = `
      <div class="scores-container">
        <h2>Final Scores</h2>
        ${scoresHTML}
      </div>
    `;
  } else {
    finalScores.innerHTML = '';
  }

  // Setup button handlers
  setupEndScreenButtons();
}

function setupEndScreenButtons() {
  const playAgainBtn = document.getElementById('playAgainBtn');
  const backToLobbyBtn = document.getElementById('backToLobbyBtn');

  // Remove old listeners by cloning
  const newPlayAgainBtn = playAgainBtn.cloneNode(true);
  const newBackToLobbyBtn = backToLobbyBtn.cloneNode(true);
  playAgainBtn.replaceWith(newPlayAgainBtn);
  backToLobbyBtn.replaceWith(newBackToLobbyBtn);

  // Play Again - Return to lobby screen
  newPlayAgainBtn.addEventListener('click', () => {
    console.log('[EndScreen] Play Again clicked');

    // Hide end screen
    document.getElementById('endScreen').hidden = true;

    // Show lobby (lobby will automatically receive LOBBY_UPDATE from server)
    document.getElementById('lobby').hidden = false;
  });

  // Back to Lobby - Leave room and return to room selection
  newBackToLobbyBtn.addEventListener('click', () => {
    console.log('[EndScreen] Back to Lobby clicked');

    // Send leave message
    send('leave');

    // Hide end screen
    document.getElementById('endScreen').hidden = true;

    // Show room selection (lobby in this case serves as room screen)
    document.getElementById('lobby').hidden = false;

    // Reload page to reset state
    setTimeout(() => {
      window.location.reload();
    }, 100);
  });
}
