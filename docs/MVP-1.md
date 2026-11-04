# MVP 1 — Boss Battle Local Simulation

## Goal
Build an independent Boss Battle demo to validate the 16:9 display and core interaction flow before backend/TikTok integration.

## Implemented
- [x] React + Vite + TypeScript.
- [x] Phaser 3 arena.
- [x] Dashboard at / and separate Game Display at /game.
- [x] BroadcastChannel sync between the two routes.
- [x] Demo arena and Azrael Boss.
- [x] Boss HP, team HP, shield, energy and timer.
- [x] Placeholder avatars; maximum 12 rendered.
- [x] JOIN, ATTACK, HEAL, DEFEND and GIFT simulation.
- [x] Event feed and demo leaderboard.
- [x] LOBBY, BATTLE, VICTORY and DEFEAT states.
- [x] GitHub Actions typecheck and production build passed.

## Not implemented
- [ ] Real TikTok LIVE connector.
- [ ] Node.js backend / Socket.IO.
- [ ] Server-authoritative game state.
- [ ] Persistent storage.
- [ ] Boss AI, individual player HP and skill cooldowns.
- [ ] Production sprites/animations.
- [ ] Unit tests for game rules.
- [ ] Manual Windows and TikTok LIVE Studio verification.

## Run
Requires Node.js 20.19+ or 22.12+ and npm.

~~~bash
git clone https://github.com/thanhtran2005isme-art/GameLiveTikTok.git
cd GameLiveTikTok
npm install
npm run dev
~~~

- Dashboard: http://127.0.0.1:5173/
- Game Display: http://127.0.0.1:5173/game
- Typecheck: npm run typecheck
- Production build: npm run build

Both routes must use the same browser and origin for BroadcastChannel synchronization.

## Manual test
1. Open Dashboard.
2. Enter a nickname and click JOIN.
3. Click Start Battle.
4. Test ATTACK / HEAL / DEFEND / GIFT.
5. Observe Boss HP, team stats, feed and leaderboard on /game.
6. Click RESET / NEXT ROUND.
7. Capture only /game in TikTok LIVE Studio using Window Capture.

## Acceptance criteria
- [x] Frontend typecheck/build passed in GitHub Actions.
- [x] Dashboard and Game Display routes exist.
- [x] Simulation actions update the game snapshot.
- [ ] User confirms local Windows run.
- [ ] User confirms LIVE Studio capture manually.

## Known issues / verification needed
- State currently lives in Dashboard memory; reload resets it.
- BroadcastChannel works only across tabs using the same browser/origin.
- State transitions after VICTORY/DEFEAT need careful testing; reset Boss before next round.
- Combat values are demo values and no cooldown/balance system exists.
- GIFT is a fake simulation action, not a TikTok gift.
- No production art/animation yet.
