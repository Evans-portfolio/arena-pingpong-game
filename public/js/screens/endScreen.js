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
        <div class="trophy-icon">
          <div class="trophy-circle"></div>
        </div>
        <div class="winner-text">${winnerName} Wins!</div>
      </div>
    `;
  } else {
    winnerDisplay.innerHTML = `
      <div class="winner-announcement">
        <div class="trophy-icon">
          <div class="draw-icon"></div>
        </div>
        <div class="winner-text">It's a Draw!</div>
      </div>
    `;
  }

  // Display final scores as table
  const finalScores = document.getElementById('finalScores');
  const finalScoresData = data.payload?.finalScores || data.finalScores || [];

  if (finalScoresData.length > 0) {
    // Sort players: winner first, then by lives, then by score
    const sortedPlayers = [...finalScoresData].sort((a, b) => {
      const aName = a.username || a.name;
      const bName = b.username || b.name;
      // Winner always first
      if (aName === winnerName) return -1;
      if (bName === winnerName) return 1;
      // Then by lives
      if (b.lives !== a.lives) return b.lives - a.lives;
      // Then by score
      return b.score - a.score;
    });

    const formatTime = (seconds) => {
      if (!seconds) return '0:00';
      const totalSeconds = Math.floor(seconds);
      const mins = Math.floor(totalSeconds / 60);
      const secs = totalSeconds % 60;
      return `${mins}:${secs.toString().padStart(2, '0')}`;
    };

    const tableHTML = `
      <div class="scores-container">
        <h2>Final Results</h2>
        <table class="results-table">
          <thead>
            <tr>
              <th>Place</th>
              <th>Player</th>
              <th>Lives Left</th>
              <th>Score</th>
              <th>Survival Time</th>
            </tr>
          </thead>
          <tbody>
            ${sortedPlayers.map((player, index) => {
              const place = index + 1;
              const placeBadge = index === 0 ? '<span class="rank-badge gold">1st</span>' :
                                index === 1 ? '<span class="rank-badge silver">2nd</span>' :
                                index === 2 ? '<span class="rank-badge bronze">3rd</span>' :
                                `<span class="rank-badge">${place}th</span>`;
              const playerName = player.username || player.name;
              const isWinner = playerName === winnerName;
              const livesCount = player.lives || 0;
              const maxLives = 5; // From config.INITIAL_LIVES

              // Create lives dots indicator
              let livesDots = '';
              for (let i = 0; i < maxLives; i++) {
                if (i < livesCount) {
                  livesDots += '<span class="life-dot active"></span>';
                } else {
                  livesDots += '<span class="life-dot lost"></span>';
                }
              }

              const survivalTime = formatTime(player.survivalTime);

              return `
                <tr class="${isWinner ? 'winner-row' : ''}">
                  <td class="place-cell">${placeBadge}</td>
                  <td class="player-cell">${playerName}</td>
                  <td class="lives-cell">
                    <div class="lives-indicator">${livesDots}</div>
                    <span class="lives-count">${livesCount}/${maxLives}</span>
                  </td>
                  <td class="score-cell">${player.score || 0} pts</td>
                  <td class="time-cell">${survivalTime}</td>
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>
      </div>
    `;

    finalScores.innerHTML = tableHTML;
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

  // Play Again - Stay in room, mark ready for rematch
  newPlayAgainBtn.addEventListener('click', () => {
    console.log('[EndScreen] Play Again clicked - preparing for rematch');

    // Send ready for rematch message
    send('ready_for_rematch');

    // Hide end screen
    document.getElementById('endScreen').hidden = true;

    // Show lobby screen (lobby will automatically receive LOBBY_UPDATE from server)
    document.getElementById('lobby').hidden = false;

    console.log('[EndScreen] Transitioned to lobby for rematch');
  });

  // Back to Lobby - Leave room and return to room selection
  newBackToLobbyBtn.addEventListener('click', () => {
    console.log('[EndScreen] Back to Lobby clicked');

    // Send leave message
    send('leave');

    // Reload page to fully reset and return to main menu
    setTimeout(() => {
      window.location.reload();
    }, 100);
  });
}
