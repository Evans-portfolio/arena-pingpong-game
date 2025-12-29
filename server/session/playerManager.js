/**
 * Player Manager
 * Assigns sides to players and handles 1-4 player modes
 */

const { PlayerSide } = require('../../shared/enums');
const config = require('../../shared/config');

class PlayerManager {
  constructor() {
    this.players = new Map(); // playerId -> { name, side, score, lives, ready }
    this.sideAssignments = new Map(); // side -> playerId
  }

  /**
   * Add a player
   */
  addPlayer(playerId, playerName) {
    this.players.set(playerId, {
      id: playerId,
      name: playerName,
      side: null, // Assigned when game starts
      score: 0,
      lives: config.INITIAL_LIVES,
      ready: false,
      eliminated: false
    });
    console.log(`[PlayerManager] Player added: ${playerName} (${playerId})`);
  }

  /**
   * Remove a player
   */
  removePlayer(playerId) {
    const player = this.players.get(playerId);
    if (!player) return;

    console.log(`[PlayerManager] Player removed: ${player.name} (${playerId})`);

    // Clear side assignment
    if (player.side) {
      this.sideAssignments.delete(player.side);
    }

    this.players.delete(playerId);
  }

  /**
   * Set player ready status
   */
  setReady(playerId, ready) {
    const player = this.players.get(playerId);
    if (player) {
      player.ready = ready;
    }
  }

  /**
   * Assign sides to players for game start
   */
  assignSides() {
    const playerCount = this.players.size;
    const activePlayers = Array.from(this.players.values());

    // Clear previous assignments
    this.sideAssignments.clear();
    activePlayers.forEach(p => {
      p.side = null;
      p.score = 0;
      p.lives = config.INITIAL_LIVES;
      p.eliminated = false;
    });

    // Assign sides based on player count
    const sides = this.getSidesForPlayerCount(playerCount);

    for (let i = 0; i < activePlayers.length && i < sides.length; i++) {
      const player = activePlayers[i];
      const side = sides[i];

      player.side = side;
      this.sideAssignments.set(side, player.id);
    }

    console.log(`[PlayerManager] Assigned sides for ${playerCount} players:`,
      Array.from(this.sideAssignments.entries()).map(([side, id]) => `${side}: ${this.players.get(id).name}`)
    );
  }

  /**
   * Get sides to use based on player count
   */
  getSidesForPlayerCount(count) {
    switch (count) {
      case 1:
        return [PlayerSide.LEFT]; // Single player on left
      case 2:
        return [PlayerSide.LEFT, PlayerSide.RIGHT]; // Classic 2-player
      case 3:
        return [PlayerSide.LEFT, PlayerSide.RIGHT, PlayerSide.TOP]; // 3-player
      case 4:
        return [PlayerSide.LEFT, PlayerSide.RIGHT, PlayerSide.TOP, PlayerSide.BOTTOM]; // All sides
      default:
        return [];
    }
  }

  /**
   * Get player by ID
   */
  getPlayer(playerId) {
    return this.players.get(playerId);
  }

  /**
   * Get player by side
   */
  getPlayerBySide(side) {
    const playerId = this.sideAssignments.get(side);
    return playerId ? this.players.get(playerId) : null;
  }

  /**
   * Get all players
   */
  getAllPlayers() {
    return Array.from(this.players.values());
  }

  /**
   * Get active players (not eliminated)
   */
  getActivePlayers() {
    return Array.from(this.players.values()).filter(p => !p.eliminated);
  }

  /**
   * Get ready players
   */
  getReadyPlayers() {
    return Array.from(this.players.values()).filter(p => p.ready);
  }

  /**
   * Get player count
   */
  getPlayerCount() {
    return this.players.size;
  }

  /**
   * Update player score
   */
  updateScore(playerId, score) {
    const player = this.players.get(playerId);
    if (player) {
      player.score = score;
    }
  }

  /**
   * Update player lives
   */
  updateLives(playerId, lives) {
    const player = this.players.get(playerId);
    if (player) {
      player.lives = lives;
      if (lives <= 0) {
        player.eliminated = true;
        console.log(`[PlayerManager] Player eliminated: ${player.name}`);
      }
    }
  }

  /**
   * Check if player is eliminated
   */
  isEliminated(playerId) {
    const player = this.players.get(playerId);
    return player ? player.eliminated : true;
  }

  /**
   * Get scores map (side -> score)
   */
  getScores() {
    const scores = {};
    for (const [side, playerId] of this.sideAssignments.entries()) {
      const player = this.players.get(playerId);
      if (player) {
        scores[side] = player.score;
      }
    }
    return scores;
  }

  /**
   * Get lives map (side -> lives)
   */
  getLives() {
    const lives = {};
    for (const [side, playerId] of this.sideAssignments.entries()) {
      const player = this.players.get(playerId);
      if (player) {
        lives[side] = player.lives;
      }
    }
    return lives;
  }

  /**
   * Get side assignments
   */
  getSideAssignments() {
    return new Map(this.sideAssignments);
  }

  /**
   * Reset all player stats
   */
  resetStats() {
    for (const player of this.players.values()) {
      player.score = 0;
      player.lives = config.INITIAL_LIVES;
      player.eliminated = false;
    }
  }


  /**
   * Check if player exists
   */
  hasPlayer(playerId) {
    return this.players.has(playerId);
  }
}

module.exports = PlayerManager;
