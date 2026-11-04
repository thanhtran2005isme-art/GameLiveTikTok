# Next Steps / Handoff

> Read this file first when continuing the project in a new session. Update it at the end of every meaningful session.

## Current handoff
- **Project:** Boss Battle LIVE
- **Repository:** https://github.com/thanhtran2005isme-art/GameLiveTikTok
- **Branch:** main
- **Updated:** 2026-11-04
- **Phase:** MVP 1 — Local Simulation
- **TikTok LIVE:** not connected
- **Backend / Socket.IO:** not implemented
- **Latest verified CI:** [GitHub Actions run 41762944990](https://github.com/thanhtran2005isme-art/GameLiveTikTok/actions/runs/41762944990); dependency install, TypeScript typecheck and Vite build passed on Node.js 22.

## What already exists
- React + Vite + TypeScript.
- Phaser 3 embedded in React.
- Dashboard at / and capture-only Game Display at /game.
- Landscape 16:9 game canvas; Phaser world is 1600 × 900.
- Demo arena and Azrael Boss drawn with Phaser Graphics.
- Up to 12 representative avatars rendered.
- Simulation actions: JOIN, ATTACK, HEAL, DEFEND and GIFT.
- Boss HP, team HP, shield, energy, timer, event feed and demo leaderboard.
- LOBBY, BATTLE, VICTORY and DEFEAT states.
- Dashboard and Game Display exchange snapshots via BroadcastChannel in the same browser/origin.

## Next tasks in priority order

### P0 — User runs the current build locally
1. Pull branch main.
2. Run npm install and npm run dev.
3. Open http://127.0.0.1:5173/ for Dashboard.
4. Open http://127.0.0.1:5173/game in the same browser.
5. Test JOIN → Start Battle → ATTACK / HEAL / DEFEND / GIFT.
6. Confirm Game Display updates without reload.
7. Capture only the /game window in TikTok LIVE Studio using Window Capture.

**Done when:** the user confirms both windows work on Windows and capture is correct. If not, record browser, console error and reproduction steps.

### P1 — Harden match state and rules
- Review transition after VICTORY or DEFEAT; never restart with Boss HP at zero.
- Ensure reset creates a clean next round.
- Review whether GIFT simulation should implicitly create a player.
- Ensure ATTACK / HEAL / DEFEND require JOIN.
- Normalize usernames to avoid duplicates from case/symbol variants.
- Add cooldowns, action limits and unit tests.

**Done when:** transitions and invalid actions are covered by tests.

### P2 — Make it a real Boss battle
- Add individual HP for each player.
- Add Boss auto-attacks and target selection.
- Give Warrior, Healer and Guardian meaningful skills/cooldowns.
- Add attack, hit, heal, shield and Boss skill animations.
- Add result summary: damage, healing, support and MVP.
- Move balance values into configuration.

**Done when:** both sides act; a team can win or lose for real gameplay reasons.

### P3 — Authoritative backend
- Add Node.js + TypeScript server.
- Move game rules out of React components into testable modules.
- Add Socket.IO for state/events.
- Server owns HP, damage, cooldown, roster and match results.
- Add event queue, rate limiting, deduplication and logs.
- Add a Simulation Adapter using the same event pipeline as the TikTok adapter.

**Done when:** multiple clients receive the same server-owned match state.

### P4 — TikTok LIVE integration
Start only after P3 and Simulation Mode are stable:
- Verify connector version, behavior and license.
- Implement a separate TikTok adapter.
- Start with CHAT commands; then add LIKE, GIFT/streak and optional events after validating payloads.
- Add reconnect, deduplication, queue limits and safe logs.
- Test with a LIVE session controlled by the developer.
- Never put cookies/session credentials in frontend code or Git.

**Done when:** real events are processed once, connector failure is visible, and Simulation Mode still works.

## Run commands
~~~bash
git clone https://github.com/thanhtran2005isme-art/GameLiveTikTok.git
cd GameLiveTikTok
npm install
npm run dev
~~~
- Dashboard: http://127.0.0.1:5173/
- Game Display: http://127.0.0.1:5173/game
- Typecheck: `npm run typecheck`
- Production build: `npm run build`
- Node.js: 20.19+ or 22.12+

## Known limitations
- No manual Windows/browser verification yet.
- No TikTok connector or real LIVE events.
- No backend or Socket.IO; BroadcastChannel only works in same browser/origin.
- Game state is frontend memory and resets on reload.
- Boss and avatars are placeholders drawn with Graphics.
- Balance values are demo values.
- No unit tests yet.
- No package lock file has been committed; generate and commit it after local dependency installation.

## New-session instructions
1. Read this file and PROJECT_STATUS.md.
2. Inspect latest main branch and working tree before editing.
3. Do not recreate MVP 1 scaffolding.
4. Pick the highest-priority unfinished task above.
5. Update PROJECT_STATUS, NEXT_STEPS, DEVELOPMENT_LOG, CHANGELOG and specialist docs before ending.
