# Next Steps / Handoff

> Read this file first when continuing the project in a new session. Update it at the end of every meaningful session.

## Current handoff

- **Project:** Boss Battle LIVE
- **Repository:** https://github.com/thanhtran2005isme-art/GameLiveTikTok
- **Branch:** main
- **Updated:** 2026-11-04
- **Current phase:** MVP 2 — Backend + Socket.IO
- **Code status:** Implemented
- **CI status:** Passed
- **Real TikTok LIVE:** Not connected
- **Manual Windows/LIVE Studio verification:** Still required
- **Latest verified code commit:** [18c4bda](https://github.com/thanhtran2005isme-art/GameLiveTikTok/commit/18c4bda101e2c9c0ae0bd8f99f4757cfb64ebfca)
- **Latest green CI:** [Run 41766473845](https://github.com/thanhtran2005isme-art/GameLiveTikTok/actions/runs/41766473845) — install, 13 tests, typecheck and production build passed on Node.js 22. The run includes the current README/docs tree.

## What exists now

- React + Vite + TypeScript frontend and Phaser 3 Game Display.
- Dashboard at / and capture-only Game Display at /game.
- Node.js + TypeScript backend on 127.0.0.1:3001.
- Socket.IO server; Dashboard and Game Display connect independently and receive the same server-owned snapshot.
- Vite proxies /api and /socket.io to the backend during development.
- Server-authoritative match state, start/reset commands and current snapshot endpoints.
- Warrior, Healer and Guardian; each player has individual HP, shield, damage, healing, support and cooldowns.
- Boss Azrael with 25,000 HP; regular single-target attack every 5 seconds and Hắc Ám Nova on every third attack.
- JOIN / ATTACK / HEAL / DEFEND / GIFT command handling through SimulationAdapter.
- Per-action cooldowns, event ID deduplication, serial queue (maximum 500 pending), global limit of 40 events/second and structured JSON logs.
- 13 passing tests, including a Socket.IO integration test with two clients.

## P0 — User runs MVP 2 locally (next action)

1. Pull the latest main branch.
2. Confirm Node.js is 20.19+ or 22.12+.
3. Run npm install.
4. Run npm run dev. This starts Vite and the backend together.
5. Open Dashboard: http://127.0.0.1:5173/
6. Open Game Display: http://127.0.0.1:5173/game in the same browser.
7. Check health: http://127.0.0.1:5173/api/health.
8. JOIN a few test viewers; start battle; try ATTACK, HEAL and DEFEND.
9. Keep the match running for at least 15 seconds to observe Boss attacks and Nova.
10. Reset the match and confirm Boss HP and player HP restore.
11. Capture only the /game window in TikTok LIVE Studio using Window Capture.

**Done when:** user confirms the Dashboard and Game Display stay synchronized through the backend, game actions work, Boss attacks, reset works and LIVE Studio captures the right 16:9 window. If a problem occurs, capture browser console + terminal output and exact reproduction steps.

## P1 — MVP 2 operational hardening

- Add admin authentication/authorization before allowing non-loopback binding.
- Add reconnect state/snapshot recovery tests.
- Add queue burst/overflow tests and metrics.
- Add persistence only when the match/history product behavior is defined.
- Review whether GIFT simulation should remain a free energy effect or later be mapped to TikTok gift events (no real Gift mapping yet).
- Improve player identity mapping when real TikTok user IDs are available.

## P2 — MVP 3 TikTok LIVE integration

- Review connector version, protocol caveats and license.
- Implement TikTok adapter separately from SimulationAdapter.
- Normalize comment events into internal GameCommandRequest.
- Start with CHAT JOIN/A/H/D commands.
- Verify LIKE payloads and batch them into milestones.
- Verify GIFT payloads and streak completion before mapping them.
- Add reconnect, deduplication, rate limits and safe diagnostics.
- Test against a LIVE controlled by the streamer.
- Never put TikTok cookies/session credentials into frontend code or Git.

**MVP 3 done when:** real LIVE events are normalized and processed once; the game continues to work in Simulation Mode if the connector disconnects.

## Commands

~~~bash
git clone https://github.com/thanhtran2005isme-art/GameLiveTikTok.git
cd GameLiveTikTok
npm install
npm run dev
~~~

**Windows shortcut:** double-click `run.bat` from the repository root. It runs the same `npm run dev` command after checking Node.js and dependencies.

- Dashboard: http://127.0.0.1:5173/
- Game Display: http://127.0.0.1:5173/game
- Backend health via Vite proxy: http://127.0.0.1:5173/api/health
- Direct backend health: http://127.0.0.1:3001/api/health
- Tests: npm test
- Typecheck: npm run typecheck
- Production build: npm run build

## Known limitations

- No real TikTok connector or real chat/like/gift/viewer events.
- Game state is in backend memory; restarting the backend resets it.
- Backend binds to loopback by default and has no admin authentication. Do not expose it to a network.
- The current SimulationAdapter uses demo identities derived from nicknames, not TikTok stable user IDs.
- Boss/avatars remain Phaser Graphics placeholders; production art/animation is not complete.
- No manual Windows or TikTok LIVE Studio test has been confirmed yet.
- No package-lock.json has been committed; use npm install rather than npm ci.

## New-session instructions

1. Read this file and PROJECT_STATUS.md.
2. Inspect latest main branch and current CI before editing.
3. Do not recreate MVP 1 or MVP 2.
4. First help the user complete P0 local verification.
5. Then choose the highest-priority unfinished task.
6. Update PROJECT_STATUS, NEXT_STEPS, DEVELOPMENT_LOG, CHANGELOG and relevant technical docs before ending.
