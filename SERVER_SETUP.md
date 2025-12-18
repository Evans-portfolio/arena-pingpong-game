# Backend Server Setup Guide

This guide covers the backend implementation for the multiplayer game (Person 1 - Backend Lead).

## 🎯 Your Responsibilities

As the Backend Lead (Person 1), you own:
- **Networking**: WebSocket connections, join/leave flow, reconnection logic
- **Session Management**: Lobby, player management, host logic
- **Server State**: Authoritative game state and broadcasting
- **Multiplayer Flow**: Player synchronization, disconnection handling

## 📁 File Structure

```
server/
├── index.js                    # ✅ Server entry point
├── network/
│   ├── websocketManager.js     # ✅ WebSocket connections & lifecycle
│   ├── messageRouter.js        # ✅ Routes messages to handlers
│   └── messageTypes.js         # ✅ Message type enums
├── session/
│   ├── lobbyManager.js         # ✅ Lobby state & updates
│   ├── playerManager.js        # ✅ Player tracking & side assignment
│   ├── modeManager.js          # ✅ Game mode selection
│   └── sessionState.js         # ✅ Session state machine
├── game/
│   └── gameState.js            # ✅ Authoritative state (basic implementation)
└── utils/
    ├── constants.js            # ✅ Server constants
    └── timer.js                # ✅ Game timer

shared/
├── enums.js                    # ✅ Shared enums
├── config.js                   # ✅ Shared configuration
└── messageContracts.js         # ✅ Message payload contracts
```

## 🚀 Quick Start

### 1. Install Dependencies

```bash
npm install
```

### 2. Start the Server

```bash
npm start
```

For development with auto-restart:

```bash
npm run dev
```

### 3. Access the Game

The server will display URLs when it starts:
- **Local**: http://localhost:3000
- **Network**: http://YOUR_IP:3000 (share this with other players)

## 🔧 Configuration

Edit [shared/config.js](shared/config.js) to adjust:
- Server port
- Tick rate (server updates per second)
- Arena dimensions
- Player limits
- Reconnection timeout

## 🔌 WebSocket Flow

### Connection Flow

1. **Client connects** → WebSocket established
2. **Client sends JOIN message** → Player added to lobby
3. **Server broadcasts PLAYER_JOINED** → All clients updated
4. **Lobby updates sent** → Players see current lobby state

### Join Message
```javascript
{
  type: 'join',
  payload: {
    playerName: 'Alice'
  }
}
```

### Reconnection

- Players disconnected < 30 seconds can rejoin with same name
- Server maintains disconnected player list
- Reconnected players receive current game state

## 📡 Message Types

### Client → Server
- `JOIN` - Join the game
- `READY` / `UNREADY` - Toggle ready status
- `SELECT_MODE` - Toggle game mode
- `START_GAME` - Start game (host only)
- `INPUT` - Player input during game
- `PAUSE_GAME` / `RESUME_GAME` - Pause/resume (host only)
- `QUIT_GAME` - End game (host only)
- `LEAVE` - Leave the game

### Server → Client
- `PLAYER_JOINED` / `PLAYER_LEFT` - Player joined/left
- `LOBBY_UPDATE` - Full lobby state
- `GAME_STARTED` - Game has started
- `GAME_STATE` - Authoritative game state (60 Hz)
- `GAME_PAUSED` / `GAME_RESUMED` - Pause/resume events
- `GAME_ENDED` - Game finished
- `ERROR` - Error message

## 🎮 Session States

The session has four states:

1. **WAITING** - In lobby, players joining/readying
2. **RUNNING** - Game in progress
3. **PAUSED** - Game paused
4. **ENDED** - Game finished, returning to lobby

## 👥 Player Management

### Host System
- First player to join becomes host
- Host can start, pause, resume, and quit game
- If host disconnects, host transfers to next player

### Side Assignment
- **1 player**: Left side only
- **2 players**: Left + Right
- **3 players**: Left + Right + Top
- **4 players**: All sides (Left, Right, Top, Bottom)

### Ready System
- All players must ready up to start (except solo)
- Lobby broadcasts updates when ready status changes

## 🔁 Game Loop

When game starts:
1. Players assigned to sides
2. Game state initialized
3. 3-second countdown begins
4. Ball launches
5. Server broadcasts state at 60 Hz
6. Server processes player input
7. Game continues until win condition or quit

## 🛡️ Error Handling

The server handles:
- Invalid messages
- Duplicate player names
- Non-host trying host actions
- Invalid game mode selections
- Reconnection timeouts
- WebSocket errors

## 🐛 Debugging

Enable detailed logging by checking console output:
- `[WebSocketManager]` - Connection events
- `[MessageRouter]` - Message routing
- `[LobbyManager]` - Lobby changes
- `[PlayerManager]` - Player events
- `[SessionState]` - State transitions
- `[GameState]` - Game loop events

## 🤝 Integration with Other Parts

### Person 2 (Gameplay Lead)
You provide the game state structure. Person 2 will implement:
- Ball physics in `physicsEngine.js`
- Collision detection
- Scoring logic in `rulesEngine.js`
- Mode effects in `modeEffects.js`

### Person 3 (Frontend Lead)
You broadcast game state. Person 3 will:
- Consume your WebSocket messages
- Render game state
- Send player input
- Handle UI/menus

## 📝 Testing Checklist

- [ ] Server starts without errors
- [ ] Players can join with unique names
- [ ] Duplicate names are rejected
- [ ] Host is assigned correctly
- [ ] Host transfers on disconnect
- [ ] Players can ready/unready
- [ ] Game modes can be toggled
- [ ] Game starts only when all ready
- [ ] Game state broadcasts at 60 Hz
- [ ] Players can disconnect/reconnect
- [ ] Reconnection timeout works
- [ ] Pause/resume works (host only)
- [ ] Game ends properly

## 🚨 Known Limitations

The current implementation has basic physics. Person 2 will enhance:
- Proper ball-paddle collision
- Ball speed ramping
- Score and lives system
- Win/elimination logic

## 📚 Next Steps

1. **Test locally** - Run server and verify all functionality
2. **Test with others** - Have teammates connect via network URL
3. **Coordinate** - Ensure Person 3 can connect and send messages
4. **Integrate** - Work with Person 2 when they add physics/rules

---

**Your backend is complete and ready for integration!** 🎉

The server provides all networking and session management needed for the multiplayer game. You can now coordinate with Person 3 (Frontend) to test the full flow.
