# Arena Pong - 4-Player Multiplayer Battle

A real-time multiplayer Pong game with modern neumorphic UI, supporting 1-4 players in an intense battle royale-style arena. Features power-ups, dash mechanics, procedural sound effects, and 60 FPS DOM-based rendering.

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
3. Enter your player name
4. Wait in lobby for players (or play solo)
5. Click **Ready**, then host clicks **Start Game**
6. Use **Arrow Keys** or **WASD** to move your paddle
7. Press **Space** to dash (2x speed boost)
8. Press **ESC** to pause/resume

### Multiplayer
- Share room code with friends (e.g., "ABC123")
- LAN URL: `http://[your-local-ip]:3000` (devices on the same Wi‑Fi/LAN)
- Public URL (Internet): use **Cloudflare Tunnel** (section below)
- Up to 4 players per room
- Multiple rooms can run simultaneously
- Real-time synchronization at 60 FPS

### Public URL via Cloudflare Tunnel (Recommended)

If you can’t deploy the server publicly, you can still satisfy “join from any browser via URL” using Cloudflare Quick Tunnel.

#### 1) Install `cloudflared`

macOS (Homebrew):
```bash
brew install cloudflared
```

Windows (winget):
```bash
winget install Cloudflare.cloudflared
```

Linux / WSL (download binary, x64):
```bash
mkdir -p ~/.local/bin
curl -L https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-linux-amd64 -o ~/.local/bin/cloudflared
chmod +x ~/.local/bin/cloudflared
~/.local/bin/cloudflared --version
```

#### 2) Start the game server
```bash
npm start
```

#### 3) Start the tunnel (gives you a public HTTPS link)
Open a second terminal in the same folder:
```bash
cloudflared tunnel --url http://localhost:3000
```

If your shell can’t find `cloudflared`, run it with the full path (Linux/WSL example):
```bash
~/.local/bin/cloudflared tunnel --url http://localhost:3000
```

In the tunnel output, find the `https://…trycloudflare.com` URL (it looks like this):
```text
https://xxxx-xxxx-xxxx.trycloudflare.com
```

Example:
```
2026-01-11T11:53:13Z INF +--------------------------------------------------------------------------------------------+
2026-01-11T11:53:13Z INF |  Your quick Tunnel has been created! Visit it at (it may take some time to be reachable):  |
2026-01-11T11:53:13Z INF |  https://liabilities-image-works-mortgage.trycloudflare.com                                |
2026-01-11T11:53:13Z INF +--------------------------------------------------------------------------------------------+
```

That `https://…` link is what you share with other players.

#### 4) How to invite players
- Open the public `https://…trycloudflare.com` link in your browser.
- Create a room.
- In the Lobby, use **Copy invite link** (or share the **Room code**).

Notes:
- The Quick Tunnel URL changes every time you restart `cloudflared`.
- For tunnel demos, have all players use the same public `https://…` URL (don’t mix with `http://localhost:3000`).

---

## ✨ Features

### 🎮 Core Gameplay
- **4-player battle arena** with square layout (left/right/top/bottom)
- **Lives system:** 5 lives per player, lose 1 per goal
- **Elimination:** Players eliminated at 0 lives become walls
- **Victory:** Last player standing wins
- **Scoring:** +10 per paddle hit, +50 per power-up, +100 per remaining life

### 🎨 Modern Neumorphic UI
- **Dark theme:** Purple/gray background (#2D2D3A) with pink accent (#FF1E5C)
- **Soft shadows:** Dual-light neumorphic design
- **Inter font:** Professional Google Fonts typography
- **Smooth animations:** Hardware-accelerated CSS transforms
- **No emojis:** Clean icon-based design
- **Glassmorphism effects:** Semi-transparent overlays with backdrop blur

### ⚡ Power-Ups (5 Types)
- **⚡ Speed Boost:** +30% paddle speed for 5 seconds
- **🔷 Enlarge Paddle:** +40% paddle size for 10 seconds
- **🛡️ Shield:** Blocks next goal (one-time use)
- **🐌 Slow Ball:** -30% ball speed for 5 seconds (global effect)
- **❤️ Extra Life:** +1 life (max 5 lives)

### 🎯 Dash Mechanic
- **Activation:** Press Spacebar
- **Effect:** 2x speed boost for 0.3 seconds
- **Cooldown:** 3 seconds
- **Sound effect:** Whoosh on activation

### 🔊 Procedural Sound Effects
- **Web Audio API:** No audio files needed
- **9 sound types:** Paddle hit, wall bounce, goal, life lost, game start/end, elimination, countdown, dash
- **Dynamic generation:** All sounds generated in real-time

### 🎮 Controls
- **Movement:** Arrow Keys OR WASD
- **Dash:** Spacebar (2x speed, 3s cooldown)
- **Pause:** ESC key
- **Quit:** Button in pause menu

### 🏆 End Screen
- **Winner announcement:** Trophy icon with name
- **Rankings:** 1st/2nd/3rd/4th place badges (gold/silver/bronze)
- **Statistics:** Lives left (●●○○○), score, survival time
- **Rematch:** "Play Again" button for quick rematch
- **Leave:** "Back to Lobby" button to return to room selection

### 🎯 Technical Excellence
- **60 FPS rendering:** RequestAnimationFrame game loop
- **No HTML canvas:** Pure DOM-based rendering with CSS
- **Hardware acceleration:** `translate3d()` on all moving elements
- **Server-authoritative:** Physics calculated server-side
- **Real-time sync:** 60 Hz WebSocket updates
- **Network play:** Accessible from any browser on local network

---

## 📁 Architecture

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
└── assets/ (if needed for future expansion)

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

````

---

## 📖 Game Rules

### 🎮 Core Gameplay

**Arena Pong** is a battle royale variation of classic Pong in a square arena.

### 🏟️ Arena & Players
- **Square arena** (800x800px)
- **1-4 players**, each controls one side
- **Player positioning:**
  - Solo: 1 player vs passive sides
  - 2 players: opposite sides (left/right or top/bottom)
  - 3 players: three sides occupied, one becomes wall
  - 4 players: left, right, top, bottom (all sides)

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

### 🕹️ Controls
- **Arrow Keys / WASD:** Move paddle along assigned side
- **Space:** Dash boost (3 second cooldown after 0.3s duration)
- **ESC:** Pause/resume game
- Movement input handled client-side, validated server-side
- Controls hint displayed at bottom of screen during gameplay

### ⏱️ Game Timer
- **Counts up** from 0:00 (M:SS format)
- Starts after 3-second countdown
- Tracked server-side
- Synchronized to all clients at 60 FPS
- Used for:
  - Player survival time calculation
  - Power-up spawn intervals (10-15 seconds)
  - Dash cooldown tracking
  - Final match statistics
- Pauses when game is paused
- Displayed at top center of arena

### 🏆 Scoring Logic
- **Primary:** Survival-based elimination (last player standing wins)
- **Secondary:** Point system for tiebreaker and stats

**Point System:**
- **+10 points** per successful paddle hit
- **+50 points** per power-up collected
- **+100 points** per remaining life at victory (winner only)
- Points tracked in HUD in real-time

**Winner determination:**
1. **Last survivor** wins (primary condition)
2. If multiple players eliminated simultaneously:
   - Higher total points wins
   - Equal points → longer survival time wins
   - Still equal → random selection

**End screen displays:**
- Winner announcement with trophy icon
- Rankings table with 1st/2nd/3rd/4th badges
- Lives left (visual dots: ●●○○○)
- Total points per player
- Survival time per player

### ⚖️ Fairness Requirements
- All players have **identical paddle sizes**
- All arena positions are **symmetrical**
- No positional advantage (corners equidistant from all players)
- Ball spawn angles equally distributed
- Physics deterministic (same input = same output)

### 🌟 Power-ups
Collectibles spawn randomly in the arena with visual indicators:

**Spawn mechanics:**
- Random position inside arena (100px margin from edges)
- Spawn interval: 10-15 seconds between spawns
- Max 2 active power-ups on field simultaneously
- Collection: Paddle touches power-up → activates
- Worth +50 points when collected

**Types:**
1. **⚡ Speed Boost** (5s duration)
   - +30% paddle movement speed
   - Stacks with dash mechanic

2. **🔷 Enlarge Paddle** (10s duration)
   - +40% paddle size
   - Easier to defend

3. **🛡️ Shield** (one-time use)
   - Blocks next goal completely
   - Visual boundary effect shows activation

4. **🐌 Slow Ball** (5s duration)
   - -30% ball speed (global effect)
   - Affects all players equally

5. **❤️ Extra Life** (instant)
   - +1 life (max 5 lives total)
   - Immediate effect

**Visual indicators:**
- Power-ups displayed as colored symbols in arena
- Legend shown at bottom of screen
- Active effects shown in HUD

---

## 🔧 Technical Details

### Performance
- **Client FPS:** 60 FPS using `requestAnimationFrame()`
- **Server Tick Rate:** 60 Hz (16.67ms per tick)
- **Rendering:** DOM-based with CSS `translate3d()` hardware acceleration
- **No Canvas:** Pure HTML/CSS rendering for compatibility
- **Network Protocol:** WebSocket for real-time bidirectional communication

### Browser Requirements
- Modern browser with ES6 module support
- Web Audio API support (for sound effects)
- WebSocket support
- CSS3 transforms and animations

### Network Configuration
- **Port:** 3000 (configurable via `PORT` environment variable)
- **Protocol:** HTTP/HTTPS + WebSocket (ws:// or wss:// depending on the page URL)
- **Local access:** `http://localhost:3000`
- **LAN access:** `http://[your-local-ip]:3000`
- **Public access:** use Cloudflare Tunnel to get an `https://…trycloudflare.com` URL
- **Firewall:** Ensure port 3000 is open for network play

### File Structure Highlights
- **No assets required:** All sounds generated procedurally via Web Audio API
- **Single HTML file:** `public/index.html` serves entire application
- **Modular JS:** ES6 modules with clear separation of concerns
- **Shared config:** `shared/config.js` contains all game constants
- **Server-authoritative:** All physics and game logic runs on server

### Configuration
Edit `shared/config.js` to customize:
- Arena size (default: 800x800px)
- Paddle dimensions (default: 80x15px)
- Ball speed (default: 5px/frame, max: 15px/frame)
- Lives count (default: 5 per player)
- Power-up spawn intervals (default: 10-15 seconds)
- Dash cooldown (default: 3 seconds)
- And more...

---

## 🎨 UI/UX Features

### Neumorphic Design System
- **Color Palette:**
  - Background: `#2D2D3A` (dark purple-gray)
  - Cards: `#32323F` (elevated surfaces)
  - Accent: `#FF1E5C` (pink/magenta)
  - Text: `#E8E8F0` (light gray)

- **Shadow System:**
  - Raised elements: Dual shadows (dark bottom-right, light top-left)
  - Inset elements: Reversed shadows for pressed effect
  - Hover: Pink glow effect (`rgba(255, 30, 92, 0.4)`)

- **Typography:**
  - Font: Inter (Google Fonts)
  - Weights: 400, 500, 600, 700, 800

### Responsive Elements
- Controls hint always visible during gameplay
- Power-up legend at bottom of screen
- HUD adapts to 2-4 players (grid layout for 3-4 players)
- Toast notifications for game events
- Pause menu overlay with permission system

### Visual Feedback
- Paddle colors: Green (left), Red (right), Blue (top), Orange (bottom)
- Paddle glow effects matching colors
- Lives indicator: Filled dots (●) vs empty dots (○)
- Score updates in real-time
- Smooth CSS transitions (0.2s duration)

---

## 🐛 Troubleshooting

### Server won't start
- Check if port 3000 is already in use: `lsof -i :3000`
- Kill existing process or change port in `shared/config.js`

### Players can't connect over network
- Verify firewall allows port 3000
- Check local IP address matches server output
- Ensure all devices on same network
- Try disabling VPN if active

### Sound not working
- Click anywhere on page first (browser requires user interaction)
- Check browser console for Web Audio API errors
- Ensure browser supports Web Audio API

### Game feels laggy
- Check network latency (ping server IP)
- Close other bandwidth-heavy applications
- Ensure server has adequate CPU resources
- Check browser performance (should be 60 FPS)

### Pause menu not working
- Ensure ESC key isn't captured by browser
- Check browser console for errors
- Only pauser can resume (by design)

---


### Development Team
- **Ekku Eemeli Lainio** 1 - Developer
- **Evans Kirui 2** - Developer
- **Oleg Synelnykov 3** - Developer

### Technologies
Built with:
- **Node.js** - Server runtime
- **Express** - HTTP server
- **ws** - WebSocket library
- **Google Fonts (Inter)** - Typography
- **Web Audio API** - Procedural sound generation

Design inspired by modern neumorphic UI principles.
