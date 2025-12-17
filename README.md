# multi-player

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