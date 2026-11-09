## 2026-11-09 — P2 / MVP 3 manual acceptance

- Review and explicitly accept or reject the optional connector's AGPL-3.0-only license before installing it.
- If accepted, run npm install, then npm install --no-save --package-lock=false tiktok-live-connector@2.5.0.
- Copy .env.example to .env; set the public TIKTOK_LIVE_USERNAME. Keep TIKTOK_LIVE_AUTO_CONNECT=false for manual Dashboard control. Optional SIGN_API_KEY is server-only.
- Start a LIVE controlled by the developer and connect from Dashboard. Confirm CONNECTED state, room ID, chat commands, like totals and completed gift streaks.
- Test network loss/recovery and LIVE end; confirm bounded retry/no retry storm.
- Run Simulation Mode while TikTok is disconnected and verify gameplay continues.
- Do not map real gifts to Energy until gift IDs, values, streak behavior and faction rules have an approved balance table.
- Do not expose the unauthenticated game server beyond loopback.

## 2026-11-09 — P1 visual acceptance after pull
- Verify 3v3: Zoro is visibly larger, feet stay on the floor, and each name/HP plate sits directly above its own head without covering the sprite.
- Verify 6v6: compact fighters and nameplates do not overlap adjacent lanes.
- Verify the center marker is subtle and no longer competes with the fighters.
- Resize Chrome and test 16:9 frame at 1366×768, 1920×1080 and a narrower window; no right-edge clipping or horizontal page scroll.
- Recheck combat hit popups after visual zoom; Phaser world-space targets must remain unchanged.

## 2026-11-09 — FE P1 complete in Draft PR #1

- Backend supportEvents now identifies actual HEAL/DEFEND source, target, amount and sequence. Shield caps send the actual granted amount.
- Independent Zoro animation queues preserve ordering of Attack/Skill/Damage/Heal/Defend and symmetric Ultimate events; dead/win/lose states take precedence; buffered animations flush after Spine finishes initializing.
- Boss-side Zoro models mirror toward Player; Phaser hit/heal/shield/Ultimate effects anchor to the correct fighter using shared coordinates.
- More than 6 fighters per side: rotate a living-priority group of 6 every 10 battle seconds; invisible participants remain in server combat.
- /game uses one main team HP/Energy HUD, a compact viewer-command strip, and end-of-round scoreboard showing HP, survivors, damage, healing, remaining shield and Gift contribution.
- CI implementation run 42562437228 passed 34/34 tests, TypeScript and build.
- Still required before merge: Chrome/Edge 1v1/3v3/6v6 visual review; actor rotation; correct combat/support popup; both Ultimate VFX; 16:9 TikTok LIVE Studio capture; 12-instance GPU/FPS test; reconnect and reset.
- No real TikTok LIVE adapter.

---

# Next Steps / Handoff

## MVP 2.6 — Symmetric Two-Faction PvP (current, 2026-11-09)

**Branch:** feat/mvp2-6-symmetric-factions · **Draft PR:** [#1](https://github.com/thanhtran2005isme-art/GameLiveTikTok/pull/1) · **CI:** [22 tests, typecheck, build PASSED](https://github.com/thanhtran2005isme-art/GameLiveTikTok/actions/runs/42557750977).

**This supersedes earlier Boss-25k-HP co-op rules documented below.** PLAYER/P/JOIN and BOSS/B now each create a real 100-HP Zoro fighter. Both sides share the same Warrior, Guardian and Healer roles, cooldowns, attacks, skills, heals, shields and gift-driven Ultimate. Azrael is no longer an attacking privileged NPC; the game is a symmetric two-team battle.

- Same-role damage is identical on each team: normal attacks Warrior 16 / Guardian 13 / Healer 10; skills Warrior 30 / Guardian 24 / Healer 20.
- 100 Energy from five simulated GIFTs triggers an Ultimate dealing 24 raw damage to every surviving opponent before shield absorption, for either faction.
- Win by eliminating the opposing team. At 180-second timeout, compare aggregate percentage HP; equal percentages mean DRAW.
- Up to six Zoro fighters from each team are shown together in Game Display. Nonvisible participants still have server-side combat state.
- Simulation Mode alternates virtual Player and Boss fighters; TikTok LIVE is still NOT connected.
- No database or admin authentication; keep backend on loopback.
- **Required before merge:** manual Chrome/Edge Spine rendering and 16:9 TikTok LIVE Studio capture/performance testing.

Read [MVP-2.6.md](MVP-2.6.md). Historical previous-MVP sections below are retained for reference.

---


> Read this file first when continuing the project in a new session. Update it at the end of every meaningful session.

## Current handoff

- **Project:** Boss Battle LIVE
- **Repository:** https://github.com/thanhtran2005isme-art/GameLiveTikTok
- **Branch:** main
- **Updated:** 2026-11-06
- **Current phase:** MVP 2.5 — Two-faction Simulation + shared Zoro fighter model; TikTok connector remains future work
- **Code status:** Server auto-combat plus Simulation Mode with virtual viewers and timed chat-like commands; TikTok LIVE API is not connected
- **CI status:** Passed — 20 tests, typecheck and production build
- **Real TikTok LIVE:** Not connected
- **Manual Windows/LIVE Studio verification:** Still required
- **Latest auto-combat implementation:** [f3e91a7](https://github.com/thanhtran2005isme-art/GameLiveTikTok/commit/f3e91a719232a144636a8c3d5bd4da5bbd2b3025) — unattended role-based attacks and skills, per-tick combat events
- **Latest Simulation Mode implementation:** [685f86d](https://github.com/thanhtran2005isme-art/GameLiveTikTok/commit/685f86de90b65158e8e904b9874fc2787a9d14a1) — Dashboard controls for 3/6/9/12 viewers and explicit TikTok-not-connected state
- **Latest Simulation Mode wiring fix:** [fd3885c](https://github.com/thanhtran2005isme-art/GameLiveTikTok/commit/fd3885c5c4f61f4e0fcfb57adc85cc3a1c559ad5) — Socket.IO handlers, shared status broadcasts and health diagnostics
- **Latest green CI:** [Run 41793164950](https://github.com/thanhtran2005isme-art/GameLiveTikTok/actions/runs/41793164950) — 20/20 tests, TypeScript typecheck and production build passed.

## What exists now

- React + Vite + TypeScript frontend and Phaser 3 Game Display.
- Dashboard at / and capture-only Game Display at /game.
- Node.js + TypeScript backend on 127.0.0.1:3001.
- Socket.IO server; Dashboard and Game Display connect independently and receive the same server-owned snapshot.
- Vite proxies /api and /socket.io to the backend during development.
- Server-authoritative match state, start/reset commands and current snapshot endpoints.
- Warrior, Healer and Guardian; each player has individual HP, shield, damage, healing, support and cooldowns.
- Boss Azrael with 25,000 HP; regular single-target attack every 5 seconds and Hắc Ám Nova on every third attack.
- JOIN / ATTACK / SKILL / HEAL / DEFEND / GIFT command handling through SimulationAdapter.
- Auto-combat runs without repeated viewer commands: role-based attack cadence, first skill after 5.5 seconds, then skill cooldown every 8 seconds. New joiners enter the same auto loop.
- Simulation Mode supports 3/6/9/12 virtual viewers. They JOIN automatically, then generate rotating ATTACK/SKILL/HEAL/DEFEND/GIFT chat-like commands every 2.5 seconds while BATTLE is active.
- Per-action cooldowns, event ID deduplication, serial queue (maximum 500 pending), global limit of 40 events/second and structured JSON logs.
- 20 passing tests, including virtual viewer creation, simulated command sequence, Socket.IO simulation start/stop, auto-combat and multi-client snapshot synchronization.

## Troubleshooting — Socket.IO 502 and Phaser AudioContext

### Socket.IO `502 Bad Gateway`

The Vite development proxy forwards `/socket.io` to `http://127.0.0.1:3001`. A 502 means the proxy cannot get a successful response from that backend target; it is not a Phaser rendering error.

1. Open `http://127.0.0.1:5173/api/health`. A healthy response is JSON with `status: "ok"`.
2. Open `http://127.0.0.1:3001/api/health` directly. If this direct URL also fails, the backend is not listening on port 3001 or it exited during startup.
3. Check the terminal running `run.bat` / `npm run dev` for a backend startup exception, especially `EADDRINUSE` (port 3001 already occupied), Node.js version errors, or TypeScript runtime errors.
4. On Windows, inspect the listener with `netstat -ano | findstr :3001`. If an old GameLiveTikTok process owns the port, stop that process before starting one fresh `run.bat` instance. Do not start multiple copies of the app.
5. If the direct health URL works but the Vite-proxied health URL fails, stop and restart the combined dev process so Vite reloads its proxy configuration.

### Phaser `AudioContext` closed errors

- The arena currently has no audio files or sound effects. `GameCanvas` therefore sets `audio: { noAudio: true }`, preventing Phaser from creating a Web Audio context it does not need.
- After pulling the fix, fully stop and restart the dev server, then hard-refresh `/game`. If the errors persist, capture the first console stack trace and the terminal output; do not repeatedly reload while the backend is returning 502.

## TikTok-style manual comment testing

1. In Dashboard, open **Khung bình luận LIVE**.
2. Enter a nickname, type a comment such as JOIN, A, S, H, D, GIFT, đánh boss or hồi máu, then press Enter or **GỬI COMMENT**.
3. Confirm the comment appears in chat history with its parsed action and processing result.
4. JOIN creates one stable viewer identity. After starting a battle, A/ATTACK, S/SKILL, H/HEAL, D/DEFEND and GIFT pass through GameEngine rules.
5. An ordinary message such as hello mọi người appears as a normal comment and does not change game state.
6. Reusing the same nickname reuses that viewer identity; a second JOIN is rejected rather than creating a duplicate player.

## P0 — Verify Simulation Mode first

1. Pull latest `main` and restart `run.bat`.
2. On Dashboard, select 3, 6, 9 or 12 viewers and press **BẬT GIẢ LẬP**.
3. Confirm virtual viewers JOIN and appear in the roster/activity feed.
4. Press **BẮT ĐẦU TRẬN**; do not press manual ATTACK/SKILL. Confirm auto-combat and rotating simulated chat/gift events affect the match.
5. Press **DỪNG GIẢ LẬP**; generated chat events stop, while already joined fighters remain until round end/reset.
6. Verify the TikTok LIVE panel remains marked not connected and no API credential is required.

## P1 — Verify Zoro Spine through the Animation Gallery

1. Pull the latest `main` branch and start the project with `run.bat` or `npm run dev`.
2. Open `http://127.0.0.1:5173/zoro-test` (or use **ZORO ANIMATION LAB** on the Dashboard). Wait for **SPINE PLAYER READY**.
3. Click all 14 animation buttons. Record whether each clip renders, whether the movement matches its label and whether any texture/effect is missing.
4. Toggle **Lặp animation** off and on, then use **Phát lại**. Confirm both one-shot and loop playback behave as expected.
5. In DevTools Network, verify `Hero_69.json`, `Hero_69.atlas.atlas` and all four PNG texture pages return HTTP 200.
6. Return to `/game`. Verify Zoro compositing over Phaser and the gameplay mapping: JOIN/rise, ATTACK/swipe, SKILL/skill4, HEAL/skill3, DEFEND/skill2, GIFT/skill1, team damage/damage, VICTORY/win and DEFEAT/dead.
7. Check the 16:9 capture in TikTok LIVE Studio, including the phone preview.

**Compatibility caveat:** Hero_69.json is exported with Spine 3.8.75, which the official Spine 3.8 runtime rejects due known export defects. A narrow JSON-parser bypass is applied only to this asset because it contains no IK/transform/path constraints; this is not a clean re-export and may reveal further issues.

**Visual verification remains pending until these checks are confirmed.** The gallery is a diagnostic page, not proof that every animation renders correctly.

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

## Asset integration notes

- Original exports stay under 69/.
- Vite serves six files under /assets/zoro/ in development and emits them to dist/assets/zoro/ for production.
- Runtime: official spine-ts Player/WebGL from Spine Runtimes 3.8; see THIRD_PARTY_NOTICES.md for licensing.
- The Spine canvas is a separate transparent WebGL layer over Phaser 3 because the official 3.8 branch has no Phaser backend.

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

- No real TikTok connector or real chat/like/gift/viewer events; only local virtual viewers are available in Simulation Mode.
- Game state is in backend memory; restarting the backend resets it.
- Backend binds to loopback by default and has no admin authentication. Do not expose it to a network.
- The current SimulationAdapter uses demo identities derived from nicknames, not TikTok stable user IDs.
- Zoro Hero 69 has an initial Spine 3.8 WebGL integration above Phaser; manual visual validation is pending. Other player fighters now animate from server combat events; automatic attacks and skills run without viewer input. Boss art remains a Graphics placeholder.
- No manual Windows or TikTok LIVE Studio test has been confirmed yet.
- No package-lock.json has been committed; use npm install rather than npm ci.

## New-session instructions

1. Read this file and PROJECT_STATUS.md.
2. Inspect latest main branch and current CI before editing.
3. Do not recreate MVP 1 or MVP 2.
4. First help the user complete P0 local verification.
5. Then choose the highest-priority unfinished task.
6. Update PROJECT_STATUS, NEXT_STEPS, DEVELOPMENT_LOG, CHANGELOG and relevant technical docs before ending.


## P0 — Verify the two-faction simulation and shared Zoro fighters

1. Pull the latest `main` and restart `run.bat`.
2. In the Dashboard comment simulator, send `PLAYER` or `P` using one nickname. Confirm this creates a Player fighter.
3. Send `BOSS` or `B` using a different nickname. Confirm this adds a Boss supporter but does not create a fighter.
4. Send `BOSS` from the Player nickname and `PLAYER` from the Boss nickname. Both must be rejected because faction choice is locked for the round.
5. Send `GIFT` from each nickname. Confirm only the matching faction Energy increases by 20 and the contributor ranking changes.
6. Reach 100 Energy for each side in a test match. Player should trigger TEAM ULTIMATE; Boss should trigger Hắc Ám Nova. Verify meters reset after the effect.
7. Open `/game`. Confirm up to six Player fighters render with the same Zoro model but independently respond to attack/skill/damage/death events. Boss supporters must not appear as fighters.
8. Confirm all players beyond the six visible fighters still auto-combat and remain on the leaderboard.
9. Reset the round. Confirm Player fighters return to the new Lobby with reset contribution/Energy; Boss-only supporters can choose a side again.

**Visual/performance validation:** six Spine instances plus Phaser are now used in the 16:9 Game Display. Check model clipping, readability on phone preview, browser GPU stability, and TikTok LIVE Studio capture. CI success alone does not prove visual rendering or performance.

## P1 — Extend the model set when new character assets are ready

- Add the new model ID to `CharacterModelId`.
- Register its JSON/atlas URLs and idle/attack/skill/damage/win/dead mappings in `src/game/characterModels.ts`.
- Keep combat values and faction rules in GameEngine independent of model IDs.
- Decide how users select a model before changing the default from `zoro`.
