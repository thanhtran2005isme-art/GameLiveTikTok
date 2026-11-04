# MVP 2 — Authoritative Backend and Realtime

**Status:** Implemented and CI verified. Manual Windows/LIVE Studio validation is still pending.

## Goals

- Move game state and combat rules from the browser to a Node.js backend.
- Make Dashboard and Game Display independent clients of the same authoritative state.
- Provide a simulation event source so gameplay can be tested without TikTok.
- Add basic command validation, queueing, deduplication, cooldowns and rate limiting.

## Delivered

### Backend and realtime
- Node.js + TypeScript server, default 127.0.0.1:3001.
- Socket.IO 4.8.4 server and client.
- Dashboard and /game each connect independently.
- Initial snapshot is sent to every connecting client.
- Vite proxies /api and /socket.io to the backend during development.
- HTTP endpoints: GET /api/health and GET /api/snapshot.

### Combat rules
- Per-player HP (100), shield, damage, healing and support.
- Auto-balanced Warrior, Healer and Guardian roles.
- ATTACK / HEAL / DEFEND cooldowns.
- Boss Azrael starts with 25,000 HP and match duration is 180 seconds.
- Boss regular attack every 5 seconds: one living player takes 22 damage before shield.
- Every third Boss attack triggers Hắc Ám Nova: all living players take 15 damage before shield.
- Party defeat when all joined players are down or when time runs out.
- Victory when Boss HP reaches zero.
- Reset starts a new Lobby round, restores Boss/player HP and clears round stats/cooldowns.

### Command pipeline
- Dashboard simulation events pass through SimulationAdapter.
- Shared GameCommandRequest contract.
- Serial FIFO queue with maximum 500 pending tasks.
- Event ID deduplication (60-second TTL and up to 10,000 cached IDs).
- Global rate limit of 40 incoming commands per second.
- Per-player, per-action cooldowns.
- Structured JSON log events for commands and match lifecycle.

### Tests
- 12 unit tests for game rules and GameEngine behavior.
- 1 Socket.IO integration test creates two independent clients and verifies both see the same server snapshot after JOIN/start/ATTACK.
- CI run [41766473845](https://github.com/thanhtran2005isme-art/GameLiveTikTok/actions/runs/41766473845) on the current repository tree (MVP 2 code from commit [18c4bda](https://github.com/thanhtran2005isme-art/GameLiveTikTok/commit/18c4bda101e2c9c0ae0bd8f99f4757cfb64ebfca)):
  - npm install: Passed.
  - npm test: 13 passed, 0 failed.
  - npm run typecheck: Passed.
  - npm run build: Passed.

## Run locally

Requires Node.js 20.19+ or 22.12+ and npm.

~~~bash
git pull origin main
npm install
npm run dev
~~~

The dev command starts Vite and the backend concurrently.

- Dashboard: http://127.0.0.1:5173/
- Game Display: http://127.0.0.1:5173/game
- Health via Vite proxy: http://127.0.0.1:5173/api/health
- Direct backend health: http://127.0.0.1:3001/api/health
- Direct backend snapshot: http://127.0.0.1:3001/api/snapshot

Other commands:

~~~bash
npm test
npm run typecheck
npm run build
~~~

## Manual test checklist

1. Run npm run dev and confirm both Vite and Node server start.
2. Open / and /game.
3. Confirm Dashboard shows GAME SERVER ONLINE.
4. Add at least three viewers with JOIN.
5. Start the match.
6. ATTACK as Warrior/Guardian/Healer and verify Boss HP decreases.
7. HEAL while a teammate is injured; verify the lowest HP teammate is restored.
8. DEFEND as Guardian; verify personal shield increases.
9. Wait at least 15 seconds to observe Boss regular attack and third-attack Nova.
10. Keep one match running until a player reaches 0 HP, or use a small test fixture; verify party defeat when all are down.
11. Reset; verify next round, Boss HP and player HP are restored.
12. Add /game as Window Capture in TikTok LIVE Studio.

## Known limitations

- No real TikTok connector/events yet. GIFT is only a simulation energy event.
- Game state is in memory and resets when backend restarts.
- Backend listens on 127.0.0.1 and no admin authentication exists. Do not expose to a network.
- Current SimulationAdapter derives demo identity from nickname. Real platform user IDs will come from MVP 3.
- No persistent match history or database.
- Boss/avatars are Phaser Graphics placeholders; production sprites/animations are not done.
- Manual tests on the user's Windows PC and capture in LIVE Studio are still unverified.
