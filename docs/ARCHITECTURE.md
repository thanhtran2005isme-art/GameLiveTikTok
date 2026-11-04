# Architecture

## 1. Current runtime architecture

~~~text
Browser (same origin :5173)
├── / Dashboard (React)
│   └── Socket.IO client
└── /game Game Display (React + Phaser)
    └── Socket.IO client
             │
             │ Vite proxy: /socket.io and /api
             ▼
Node.js backend (127.0.0.1:3001)
├── HTTP health/snapshot endpoints
├── Socket.IO server
├── SimulationAdapter
├── SerialEventQueue
├── GameEngine
│   ├── authoritative match snapshot
│   ├── command validation / cooldown / dedupe
│   ├── player roles / HP / shield
│   └── Boss timer / attacks / Nova
└── Structured JSON logger
~~~

## 2. Current data flow

1. Dashboard and Game Display open independent Socket.IO connections.
2. Every client receives the current game snapshot when it connects.
3. Dashboard sends simulation commands or admin start/reset commands to the backend.
4. The backend validates commands and passes accepted player commands through SimulationAdapter.
5. GameEngine serializes accepted actions through a bounded FIFO queue.
6. Game rules update the authoritative snapshot; the server broadcasts the new snapshot to all clients.
7. Phaser only renders the snapshot; it does not decide damage, HP or match outcomes.

The old BroadcastChannel path is no longer used by the active frontend. The same-origin Socket.IO backend replaces it.

## 3. Current module responsibilities

| File | Responsibility |
|---|---|
| src/App.tsx | Dashboard, Game Display and Socket.IO client hooks |
| src/types.ts | Re-export shared typed contracts |
| shared/types.ts | GameSnapshot, ArenaPlayer, command/result and Socket.IO contracts |
| src/game/GameCanvas.tsx | Phaser lifecycle in React |
| src/game/BossArenaScene.ts | Render arena, Boss, avatars, HP/shield indicators and effects |
| server/src/index.ts | Start backend and game ticker |
| server/src/createGameServer.ts | HTTP endpoints, Socket.IO handlers and SimulationAdapter wiring |
| server/src/adapters/SimulationAdapter.ts | Route simulated events to GameEngine |
| server/src/game/GameEngine.ts | Authoritative state, validation, queue, dedupe and global rate limit |
| server/src/game/EventQueue.ts | Serial bounded event queue |
| server/src/game/rules.ts | Combat rules and match transitions |
| server/src/observability/logger.ts | Structured JSON server logs |

## 4. Socket.IO contract

Client → Server:
- game:command — submit player action (eventId, userId, displayName, action).
- admin:start — start a battle from Lobby.
- admin:reset — restore players/Boss and begin next Lobby round.

Server → Client:
- game:snapshot — authoritative GameSnapshot.
- game:action-result — accepted/rejected command result.
- game:admin-result — start/reset result.
- server:status — backend online status and queue depth.

## 5. Backend safeguards

- Runtime payload validation for event ID, user ID, display name and action.
- Player identity normalized from user ID; simulation currently uses demo identity.
- Duplicate event IDs ignored for 60 seconds (up to 10,000 cached IDs).
- Global command rate limit: 40 events/second.
- Bounded serial queue: 500 pending tasks.
- Per-action cooldowns for ATTACK, HEAL and DEFEND.
- Structured JSON logs for commands, rejected actions and match operations.

These are MVP-level safeguards, not a complete public multi-tenant anti-abuse solution.

## 6. Target TikTok integration

~~~text
TikTok LIVE connector (future, not implemented)
       ↓
TikTok Adapter (future)
       ↓
Normalized GameCommandRequest / internal events
       ↓
Existing GameEngine command pipeline
       ↓
Authoritative snapshot
       ↓
Socket.IO
       ↓
Dashboard + Game Display
~~~

TikTok payload parsing must stay outside game rules. The connector remains replaceable.

## 7. Runtime limitations

- State is in memory; backend restart resets the current match.
- Backend listens on 127.0.0.1 by default.
- There is no admin authentication; do not expose the server to LAN/Internet.
- No persistent database or match history yet.
- No TikTok adapter or real LIVE event source yet.
