# 🎮 Arena – Quad Pong

A real-time multiplayer arcade game inspired by classic Pong, featuring
a neon-themed interface, competitive gameplay, dash mechanics and
room-based multiplayer sessions.

Designed for up to four players. The last player with remaining lives wins.

## ✨ Features

- Multiplayer gameplay for up to 4 players
- Room creation and unique room codes
- Private multiplayer sessions
- Real-time player movement
- Player lives and elimination system
- Paddle dash mechanics
- In-game timer
- Live player status
- Winner announcement and leaderboard
- Game restart and lobby navigation
- Neon-themed arcade interface

## 📸 Screenshots

### 1. Main Menu

Players can enter their name, select the number of players,
create a new room or join an existing session.

![Main Menu](screenshots/arena-01-main-menu.webp)

### 2. Waiting Room

The host receives a unique room code to share with friends.

![Waiting Room](screenshots/arena-02-waiting-room.webp)

### 3. Join Room

Players can join an existing multiplayer session.

![Join Room](screenshots/arena-03-join-room.webp)

### 4. Room Code Entry

Players enter their username and the shared room code.

![Room Code](screenshots/arena-04-room-code-entered.webp)

### 5. Multiplayer Lobby

The lobby displays connected players before the game begins.

![Multiplayer Lobby](screenshots/arena-05-multiplayer-lobby.webp)

### 6. Real-Time Gameplay

Players compete inside an octagonal arena, defending their
positions while trying to eliminate opponents.

![Gameplay](screenshots/arena-06-live-gameplay.webp)

### 7. Game Over and Leaderboard

The game announces the winner and displays the final leaderboard.

![Leaderboard](screenshots/arena-07-game-over-leaderboard.webp)

## 🚀 Quick Start

### Install Dependencies

```bash
./game.sh install
```

### Start the Game

```bash
./game.sh start
```

Open your browser and navigate to:

http://localhost:5173

## 🕹️ How to Play

1. Enter your player name.
2. Select the number of players.
3. Create a room.
4. Share the generated room code with your friends.
5. Wait for players to join.
6. Start the game.
7. Defend your position and protect your remaining lives.
8. Be the last surviving player to win.

## ⌨️ Controls

| Key | Action |
|---|---|
| Left Arrow / A | Move left |
| Right Arrow / D | Move right |
| Space | Dash |
| ESC | Pause menu |

## 🛠️ Game Management Commands

| Command | Description |
|---|---|
| `./game.sh install` | Install dependencies |
| `./game.sh start` | Start the game |
| `./game.sh stop` | Stop the game |
| `./game.sh status` | Check game status |
| `./game.sh logs` | View application logs |
| `./game.sh help` | Display available commands |

## 🌐 Play Online with Friends

Use ngrok to expose the locally running application
to players outside your network.

Start the game:

```bash
./game.sh start
```

In a separate terminal:

```bash
ngrok http 5173
```

Share the generated public URL with your friends.

Players can then access the game and join using
the generated room code.

## 📋 Requirements

- Node.js v18 or higher
- Modern web browser
- Bash-compatible terminal
- ngrok (optional, for remote multiplayer)

## 🔧 Troubleshooting

### Check Application Status

```bash
./game.sh status
```

### View Application Logs

```bash
./game.sh logs
```

### Restart the Application

```bash
./game.sh stop
./game.sh start
```

### Permission Denied

If the management script is not executable:

```bash
chmod +x game.sh
```

## 📚 Project Objectives

This project demonstrates practical software development concepts,
including:

- Real-time multiplayer communication
- Game state management
- Multiplayer room management
- Interactive user interface development
- Game mechanics and collision handling
- Application lifecycle management
- Shell scripting and automation
- Remote application accessibility

---

Built as part of my software development portfolio.