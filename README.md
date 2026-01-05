# Multi-Player Pong Game

A real-time multiplayer pong game with room-based matchmaking, supporting 1-4 players.

## 🚀 Quick Start

### Installation
```bash
npm install
```

### Running the Server
```bash
# Start the server
npm start

# Stop the server
npm stop

# Restart the server
npm restart

# Development mode (auto-restart on changes)
npm run dev
```

### Playing the Game
1. Open browser to `http://localhost:3000`
2. **Create Room** or **Join Room** with room code
3. Wait in lobby for players (or play solo)
4. Click **Ready** then **Start Game**
5. Use **Arrow Keys** or **WASD** to move your paddle

### Multiplayer
- Share room code with friends (e.g., "ABC123")
- Network URL: `http://[your-ip]:3000` (shown in server logs)
- Up to 4 players per room
- Multiple rooms can run simultaneously

---

## 📁 Architecture

web-game multi-player
A web-browser multiplayer game 



````
Server-side (Authoritative)
server/
├── index.js
│   └── Server entry point
│       - starts WebSocket server
│       - exposes public join URL
│
├── network/
│   ├── websocketManager.js
│   │   └── connections, join/leave, reconnect
│   │
│   ├── messageRouter.js
│   │   └── routes messages (input, menu, system)
│   │
│   └── messageTypes.js
│       └── enums for message kinds
│
├── session/
│   ├── lobbyManager.js
│   │   └── player names, host, readiness
│   │
│   ├── playerManager.js
│   │   └── assign sides, handle 1–4 player modes
│   │
│   ├── modeManager.js
│   │   └── selected game modes (ball/paddle/speed)
│   │
│   └── sessionState.js
│       └── waiting / running / paused / ended
│
├── game/
│   ├── gameState.js
│   │   └── authoritative state snapshot
│   │
│   ├── physicsEngine.js
│   │   └── ball movement, collisions, speed
│   │
│   ├── rulesEngine.js
│   │   └── scoring, lives, elimination, winner
│   │
│   └── modeEffects.js
│       └── apply size/speed modifiers
│
└── utils/
    ├── constants.js
    │   └── sizes, speeds, limits
    │
    └── timer.js
        └── shared game timer

 Client-side (Browser / DOM-only)
public/
├── index.html
│   └── join screen (name input)
│
├── lobby.html
│   └── player list + mode selection
│
├── game.html
│   └── arena, HUD, menu overlay
│
├── css/
│   ├── reset.css
│   ├── lobby.css
│   ├── game.css
│   └── themes.css
│       └── colors, paddle styles, backgrounds
│
├── js/
│   ├── app.js
│   │   └── client bootstrap
│   │
│   ├── network/
│   │   ├── socketClient.js
│   │   └── stateSync.js
│   │
│   ├── systems/
│   │   ├── inputSystem.js
│   │   └── keyboard mapping, no long-press glitches
│   │
│   │   ├── renderSystem.js
│   │   └── DOM transforms + requestAnimationFrame
│   │
│   │   ├── gameLoop.js
│   │   └── update / render orchestration
│   │
│   │   ├── audioSystem.js
│   │   └── sound effects
│   │
│   │   └── uiSystem.js
│   │       └── menus, messages, scoreboard
│   │
│   └── screens/
│       ├── joinScreen.js
│       ├── lobbyScreen.js
│       ├── gameScreen.js
│       └── endScreen.js
│
├── assets/
│   ├── images/
│   │   ├── ball-tennis.png
│   │   ├── paddle-left.png
│   │   ├── paddle-right.png
│   │   ├── paddle-top.png
│   │   └── paddle-bottom.png
│   │
│   └── sounds/
│       ├── hit.wav
│       ├── score.wav
│       ├── start.wav
│       ├── pause.wav
│       └── win.wav

 Shared (Client + Server)
shared/
├── enums.js
│   └── player sides, modes, states
│
├── messageContracts.js
│   └── agreed server/client payload formats
│
└── config.js
    └── default game settings
Root
README.md
package.json



Workload Split (3 People)
This split minimizes overlap, avoids merge chaos, and maps well to skills.

 Person 1 — Networking & Server Logic (Backend Lead)
Primary responsibility:
 Everything authoritative and multiplayer-related
Owns:
server/network/
server/session/
server/game/gameState.js
shared/messageContracts.js
Tasks:
WebSocket connections
Lobby & player join flow
Unique player names
Host logic (start/pause/quit)
Server tick & timer
Broadcasting state
Handling disconnects
Review talking points:
“The server maintains authoritative game state and ensures synchronization between all players.”

Person 2 — Game Logic & Modes (Gameplay Lead)
Primary responsibility:
How the game behaves
Owns:
server/game/physicsEngine.js
server/game/rulesEngine.js
server/game/modeEffects.js
server/session/modeManager.js
shared/enums.js
shared/config.js
Tasks:
Ball movement & collisions
Paddle hitboxes
Scoring & win conditions
1/2/3/4 player logic
Ball size modes
Paddle size modes
Speed increase mode
Fairness guarantees
Review talking points:
“All gameplay modifiers are symmetrical and applied equally to all players to maintain fairness.”

 Person 3 — Frontend, UI & Performance (Client Lead)
Primary responsibility:
What players see, hear, and feel
Owns:
public/js/systems/
public/js/screens/
All HTML & CSS
Assets integration
Performance tuning
Tasks:
DOM-based rendering
requestAnimationFrame loop
Keyboard input (no glitches)
Menu overlay (pause/resume/quit)
Scoreboard & timer UI
Sound effects
Performance profiling (FPS)
```
´´´

---

````

## Game Rules

### 🎮 Core Gameplay

**multi-player** is a battle royale variation of classic Pong in an octagonal arena.

### 🏟️ Arena & Players
- **Octagonal field** (8 sides)
- **2-4 players**, each controls one side
- **Player positioning:**
  - 2 players: opposite sides (top/bottom or left/right)
  - 3 players: evenly spaced (120° apart)
  - 4 players: top, bottom, left, right (90° apart)

### ❤️ Lives & Elimination
- Each player starts with **5 lives**
- **Lose 1 life** when ball passes through your zone (goal)
- **Eliminated** when lives reach 0
- Eliminated players' paddles removed from field → **replaced by solid wall**
- Wall reflects ball (same as other walls)
- **Win condition:** Last player standing (all others eliminated)

### ⚡ Ball Physics
**Starting:**
- Spawns at arena center
- Random angle **towards active players** (not corners)
  - Calculates angles based on active paddle positions
  - Adds ±10° randomization for variety
  - Ensures ball heads towards playable zones, not corners
- Base speed: defined in `shared/config.js` (e.g., 5 pixels/frame at 60 FPS)

**Collisions:**
1. **Paddle hit:**
   - Reflects based on hit position (angle changes)
   - **Speed increases by 2% per paddle hit** (walls don't increase speed)
   - Resets "no-contact" timer
   
2. **Wall bounce (empty side):**
   - Perfect reflection (angle of incidence = angle of reflection)
   - **No speed change** (only paddle hits increase speed)
   - Resets "no-contact" timer
   
3. **Corner bounce:**
   - Diagonal reflection (angle of incidence = angle of reflection)
   - No speed change
   - Resets "no-contact" timer

4. **Goal (player's zone):**
   - Player loses 1 life
   - Ball respawns at center with new random angle
   - Speed resets to base

**Auto-respawn:**
- If ball doesn't contact ANY surface for 7 seconds → respawn at center
- Prevents infinite stuck states

### 🎯 Paddle Mechanics
- **Size:** Fixed width defined in `shared/config.js` (~12.5% of arena width)
- **Hitbox:** Rectangle collision area aligned to player's wall
- **Movement range:** Restricted to assigned side (cannot cross into adjacent zones)
- **Collision priority:** Paddle > Wall (if overlapping zones)

**Movement:**
- **Normal speed:** Base movement velocity
- **Dash (Space bar):** 
  - Temporary speed boost (2x normal speed)
  - Duration: 0.5 seconds
  - Cooldown: 2 seconds after dash ends
  - Cannot dash while cooldown active
  - Cooldown tracked per player in game state

### 🕹️ Controls (Person 3 responsibility)
- **Arrow Keys / WASD:** Move paddle along assigned side
- **Space:** Dash boost (2 second cooldown)
- Movement input handled client-side, validated server-side

### ⏱️ Game Timer
- **Counts up** from 0:00.000 (MM:SS.mmm format)
- Starts when game begins (all players ready)
- Tracked server-side in `utils/timer.js`
- Synchronized to all clients every frame (60 FPS)
- Used for:
  - Player survival time calculation
  - Power-up spawn intervals
  - Dash cooldown tracking
  - Final match statistics
- Pauses when game is paused

### 🏆 Scoring Logic
- **Primary:** Survival-based elimination (last player standing wins)
- **Secondary:** Point system for tiebreaker and stats

**Point System:**
- **+10 points** per successful paddle hit (deflect ball)
- **+50 points** per power-up collected (incentivizes risk-taking)
- **+100 points** per remaining life at victory (winner only)
- **+0 points** for wall bounces (no paddle involvement)
- Points tracked per player throughout match
- Points accumulate until elimination
- Winner receives bonus for remaining lives (rewards defensive play)

**Winner determination:**
1. **Last survivor** wins (primary condition)
2. If multiple players eliminated simultaneously (rare edge case):
   - Higher total points wins
   - Equal points → higher survival time wins
   - Still equal → random selection

**End screen displays:**
- Winner name
- All players' survival times
- All players' total points
- Elimination order (1st out, 2nd out, etc.)

**Implementation notes:**
- Track `playerScore` alongside `playerLives` in game state
- Increment score in `physicsEngine.js` on paddle collision
- Include in final stats broadcast

### ⚖️ Fairness Requirements
- All players have **identical paddle sizes**
- All arena positions are **symmetrical**
- No positional advantage (corners equidistant from all players)
- Ball spawn angles equally distributed
- Physics deterministic (same input = same output)

### 🌟 Power-ups (Bonus Feature)
Optional collectibles with server-side spawn logic:

**Spawn mechanics:**
- Random position inside arena (not in goal zones)
- Spawn interval: 10-15 seconds
- Max 2 active power-ups on field
- Collision: Ball touches power-up → activates for last paddle owner

**Types:**
1. **Speed Boost** (5s duration)
   - Paddle movement speed +50%
   
2. **Enlarge Paddle** (10s duration)
   - Paddle size +40%
   
3. **Shield** (one-time)
   - Next goal doesn't remove life
   
4. **Slow Ball** (5s duration)
   - Ball speed -30%
   
5. **Multiball** (10s duration)
   - Spawns 2 additional balls
   - All balls active simultaneously
   
6. **Extra Life** (instant)
   - +1 life (max 5)
