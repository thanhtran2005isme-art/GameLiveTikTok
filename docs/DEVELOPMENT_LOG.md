## 2026-11-09 — Session: P2 TikTok LIVE adapter foundation

**Scope:** MVP 3 input integration, while preserving MVP 2.6 symmetric PvP and P1 presentation work.

**Implemented**
- Extracted shared command parsing and added server-side TikTokAdapter.
- CHAT → stable tiktok:{userId} identity → GameCommandRequest → GameEngine.
- LIKE → deduplicated cumulative count + configurable milestones.
- GIFT → streak-aware completion and telemetry, with no automatic Energy grant.
- Bounded reconnect, explicit offline/stream-end state, safe errors and throttled status updates.
- Dashboard connect/disconnect controls and server-side environment configuration.

**Validation design**
- Fake connector tests cover chat routing, 64-bit ID preservation, duplicate events, ordinary comments, likes, completed gift streaks and reconnect.
- CI on commit 4133464: 39/39 tests PASS, TypeScript PASS, production build PASS.
- Live integration remains gated on optional package license acceptance and a controlled active LIVE session.

**Risk decision**
- Candidate package is v2.5.0 / AGPL-3.0-only. It is dynamically loaded and not committed as a dependency until the owner accepts the license. No TikTok cookies/session credentials are used.

## 2026-11-09 — FE P1 combat presentation

Scope: ordered Zoro animations, two-team facing, Heal/Shield/Ultimate VFX, six-fighter view rotation, compact HUD and post-match scoreboard.

Delivered in Draft PR #1: supportEvents contract; combat/support/faction-event sequence handlers; FIFO Zoro animation playback; target-specific side VFX; rotation every ten seconds with more than six active fighters; scoreboard. GitHub Actions run 42562437228 passed 34/34 tests, TypeScript and build.

Known limitations: Chrome/Edge animation and 12 WebGL player performance are not yet verified on livestream hardware. Keep PR Draft until visual checks and capture are verified.

---

## 2026-11-09 — Session: symmetric PvP two-faction combat

**Goal:** complete two real, equal teams instead of one Player team and Boss-only supporters.

**Delivered:** backend/shared faction fields, Boss fighters, role matching, PvP balance, self-contained match lifecycle, team HP, event target/faction, equal Energy Ultimate, two Zoro armies, Game Display HUD, tests and CI.

**Commits:** backend 69d1fbc, frontend 26eac32, tests 24b8794, fixes 3c5d1c1 and 48f5f8e.

**Verification:** GitHub Actions [run 42557750977](https://github.com/thanhtran2005isme-art/GameLiveTikTok/actions/runs/42557750977) PASS: 22/22 tests, typecheck and build. **No verified browser/Windows/Spine capture yet.**

**Next:** test manually 1v1, 3v3 and 6v6, 12 Spine WebGL instances, simultaneous Ultimate effects, reset and TikTok LIVE Studio 16:9 capture.

---

# Development Log


## 2026-11-04 — Session 07: Add Zoro Animation Test Gallery

**Goal:** inspect every existing Hero 69 Spine animation in browser before finalizing gameplay mappings.

**Implemented:**
- Added a separate React route at `/zoro-test` and a Dashboard shortcut named **ZORO ANIMATION LAB**.
- Reused the current Spine 3.8 WebGL Player and Vite asset URLs; kept the original `69/` source exports unchanged.
- Added one preview player with 14 animation buttons, grouped into basic, combat and skill clips.
- Added loop / play-once selection, replay control, selected clip metadata, loading status and visible load-error output.
- Kept the gallery isolated from Socket.IO, Phaser and GameEngine; it does not change gameplay state.
- Updated README, architecture, project status, decisions, changelog and handoff notes.

**Verification:**
- Source and route integration committed to `main`.
- TypeScript, unit tests and production build still require CI verification after these commits.
- No browser render or manual inspection has been performed in this environment. In particular, the Spine 3.8.75 JSON compatibility exception still needs visual validation.

**Next:** open `/zoro-test`, inspect all 14 clips, report any blank or incorrect animations, then adjust gameplay mappings based on what the model actually shows.

## 2026-11-04 — Session 11: TikTok-style manual comment simulator

**User feedback:** Simulation Mode only had action buttons and lacked a place to type a comment like a TikTok LIVE viewer.

**Implemented:**
- Added a Dashboard nickname field, text-comment composer, Enter/send behavior and chat-style history.
- Added backend parsing for JOIN, A/ATTACK, S/SKILL, H/HEAL, D/DEF/DEFEND, GIFT and Vietnamese aliases.
- Ordinary text comments remain visible as IGNORED; only recognized commands reach GameEngine.
- A normalized nickname maps to one stable local commenter identity, preventing duplicate players from repeated comments.
- Retained former action buttons under a collapsed quick-test disclosure.
- Added parser/adapter unit tests and a Socket.IO acknowledgement integration test.

**Next:** test one nickname sending JOIN, start a battle, send A/S/H/D, send a normal sentence, and confirm chat result and game state.

## 2026-11-04 — Session 10: Phaser audio lifecycle and Socket.IO 502 diagnosis

**Reported browser logs:** `/socket.io` returned HTTP 502 from the Vite proxy; Phaser also reported attempts to suspend/resume a closed `AudioContext`.

**Inspection:**
- Vite proxies `/socket.io` to `http://127.0.0.1:3001`, matching the backend's default host and port.
- The Windows launcher starts Vite and the backend together via `npm run dev`.
- `GameCanvas` instantiated Phaser with default Web Audio even though the current scene has no sound assets or playback calls.

**Change:**
- Set `audio: { noAudio: true }` on the Phaser game config so Phaser uses its no-audio manager and does not create an unused Web Audio context.
- Added operational steps to test both proxied and direct `/api/health` endpoints and diagnose a port-3001 startup/bind failure.

**Verification caveat:** repository source was inspected and the patch was prepared, but browser runtime behavior and the user's local backend process cannot be observed from GitHub. A green CI run can verify types/build, not prove that their local port 3001 is healthy.

**Next:** pull the commit, restart one `run.bat` instance, verify both health URLs return `status: ok`, then open `/game` and check whether the AudioContext errors disappear.


## 2026-11-04 — Session 09: Explicit local Simulation Mode

**Goal:** keep the game testable before TikTok LIVE API integration, with realistic virtual viewers and chat-like inputs.

**Implemented:**
- Expanded SimulationAdapter from a single-command relay into a controllable virtual viewer source.
- Dashboard can create 3, 6, 9 or 12 stable virtual identities. They JOIN through the same internal command handler.
- While BATTLE is active, the simulator generates one rotating ATTACK/SKILL/HEAL/DEFEND/GIFT event every 2.5 seconds. It pauses outside BATTLE and can be stopped from Dashboard.
- Added shared simulation status events and explicit TikTok unavailable state; no API key/session/cookie is needed for local testing.
- The adapter uses the existing GameCommandRequest and GameEngine pipeline so a future TikTok adapter can replace only the input source.

**Verification:** the final Socket.IO handler implementation passed CI run [41793164950](https://github.com/thanhtran2005isme-art/GameLiveTikTok/actions/runs/41793164950) on commit [fd3885c](https://github.com/thanhtran2005isme-art/GameLiveTikTok/commit/fd3885c5c4f61f4e0fcfb57adc85cc3a1c559ad5): 20/20 tests, TypeScript typecheck and production build. Browser behavior and real TikTok integration remain unverified.

**Next:** run Simulation Mode with 3 and then 12 viewers, start a match, observe viewer feed events and automatic combat, then stop simulation and verify no further simulated chat events arrive.


## 2026-11-04 — Session 08: Automatic combat without manual buttons

**Problem:** the previous combat build only acted after a viewer/dashboard ATTACK or SKILL command. Starting a battle did not schedule player actions, so the party stood idle unless commands were pressed.

**Implemented:**
- Battle start schedules each joined fighter for automatic attacks and role skills; staggered start times prevent every fighter hitting on the same frame.
- Warrior attacks every 2.7 s, Guardian every 3.0 s, Healer every 3.2 s. First role skill occurs after 5.5 s and subsequent role skills follow the 8 s cooldown.
- The backend tick processes automatic actions even on sub-second ticks, independently from the countdown timer. Up to 16 due actions are processed per tick.
- Players who JOIN during an active battle are included. Manual ATTACK/SKILL remain optional simulation inputs.
- Added a bounded `combatEvents` stream so simultaneous events carry actor, action, damage and sequence details to the renderer.
- Phaser consumes each combat event, animates the corresponding visible fighter, and displays its damage number.
- Dashboard explicitly indicates AUTO-COMBAT while a match is active.

**Verification:** CI run [41791844486](https://github.com/thanhtran2005isme-art/GameLiveTikTok/actions/runs/41791844486) on commit [f3e91a7](https://github.com/thanhtran2005isme-art/GameLiveTikTok/commit/f3e91a719232a144636a8c3d5bd4da5bbd2b3025) passed dependency installation, 17 unit/integration tests, TypeScript typecheck and production build. Browser visual behavior and LIVE Studio capture remain unverified.

**Next:** run one battle with several JOINed test viewers. Start the match and do not touch ATTACK/SKILL; observe automatic basic attacks and skill rotations, Boss HP decreasing, and the battle ending on Boss defeat or timeout.


## 2026-11-04 — Session 07: Make fighters attack the Boss

**Problem:** the server already reduced Boss HP after ATTACK, but Phaser kept every fighter static in formation. The old global flash did not identify the attacking player and offered no distinct skill attack.

**Implemented:**
- Added server-authoritative SKILL with role abilities: Warrior Long Trảm (up to 1,100 damage), Guardian Địa Chấn (900), Healer Thánh Quang (780), each with an 8-second per-player cooldown.
- Added Dashboard SKILL simulation control and `S / SKILL` command guidance.
- Phaser compares player damage across authoritative snapshots and animates only the fighter who dealt damage: run/approach, strike or cast a role-specific skill, then return to formation.
- Added boss hit flash/shake, impact sparks and floating damage popups.
- Moved Zoro's Spine overlay left to keep the Boss hit area visible.
- Added unit and Socket.IO integration tests for SKILL.

**Verification:** CI run [41788323754](https://github.com/thanhtran2005isme-art/GameLiveTikTok/actions/runs/41788323754) passed dependency installation, 14 unit/integration tests, TypeScript typecheck and production build. Browser runtime, animation readability and TikTok LIVE Studio capture have not been manually verified.

**Next:** test Warrior, Healer and Guardian attacks using Dashboard simulation; tune animation scale/timing for the 16:9 output and phone preview.


## 2026-11-04 — Session 06: Diagnose Spine 3.8.75 rejection

**Problem:** browser reported `Unsupported skeleton data, please export with a newer version of Spine.` while reading `Hero_69.json`.

**Root cause:** official Spine 3.8 runtime explicitly rejects editor version 3.8.75 in `SkeletonJson.readSkeletonData`. Spine 3.8.76 changelog lists fixes for corrupt JSON/binary export, IK constraint timeline export and JSON ordering.

**Asset inspection:** Hero_69.json has no top-level IK, transform or path constraints and no animation IK timelines. Repository does not contain the original `.spine` authoring project, only exported JSON/atlas/textures and Unity assets.

**Fix:** added an asset-specific bypass of the 3.8.75 rejection in the vendored JSON parser only; the binary parser rejection remains. Added `stopRendering()` in the player error callback to prevent continuous repeated load attempts if another parse/load error remains.

**Caveat:** this allows the parser to attempt loading; it is not equivalent to re-exporting a 3.8.76+ project. Visual accuracy of the 14 animations remains unverified. If the authoring project is obtained, re-export and restore the upstream version guard.

**Next:** user pulls main, hard-refreshes `/game`, checks whether Zoro renders and tests the mapped animations. Capture the first remaining error if the skeleton still fails.


## 2026-11-04 — Session 05: Integrate existing Zoro Spine 2D assets

**Goal:** use the model already committed in folder 69/ without re-exporting or changing the Unity source files.

**Asset inspection:**
- Confirmed Hero_69.json exports Spine 3.8.75 with 35 bones, 33 slots and one default skin.
- Found 14 animations: beat, damage, dead, idling, rise, run, skill1–skill5, standby, swipe and win.
- Confirmed the atlas references four textures: Hero_69.png, Hero_692.png, Hero_693.png and Hero_694.png.
- Kept the original exports unchanged; no texture slicing or lossy conversion.

**Implementation:**
- Added the official Spine 3.8 WebGL Player from upstream branch commit 8b4844bd4b193ba9e54487ed397a777993cbad56.
- The official 3.8 branch includes spine-ts Player/WebGL but no Phaser backend. The character is rendered on a transparent player canvas above the Phaser arena rather than installing a mismatched Spine 4.x package.
- Added Vite dev serving and production emission for the six required source files.
- Added Hero69Character with first-pass mappings for game actions and match outcomes.
- Added runtime license notice and updated project documentation.

**Verification:**
- Implementation added; CI and production build are pending for this commit.
- No browser screenshot, Windows manual run or LIVE Studio visual confirmation has been performed.
- Animation mapping is provisional and needs visual inspection.

**Next:** run /game; confirm all four texture pages load and verify each mapped animation. Then tune Zoro placement/scale and decide how to visualize multiple viewer roles.


Append an entry for each meaningful work session. Do not rewrite old entries to make history look like the current state.

## 2026-11-04 — Session 04: Windows one-click launcher

**Goal:** make it easy to start the MVP 2 frontend and backend on Windows.

**Implemented:**
- Added root `run.bat`.
- Checks that the script is run from the repository root and that Node.js/npm are installed.
- Enforces the project's supported Node.js range (20.19+ or 22.12+).
- Runs `npm install` automatically when Vite, tsx or concurrently dependencies are missing.
- Calls the existing `npm run dev`, which starts Vite and the Node backend together and stops the paired processes on failure.
- Updated README, NEXT_STEPS, PROJECT_STATUS and CHANGELOG with Windows startup instructions.

**Verification:**
- Reviewed the batch commands and confirmed they match the existing `package.json` scripts.
- Windows double-click execution has not been run in this environment; user confirmation is still required.
- CI will run against this commit after push.

**Next:** user double-clicks `run.bat`, verifies Dashboard/Game Display and reports any terminal output or error.

## 2026-11-04 — Session 03: MVP 2 authoritative backend and realtime

**Goal:** move match state from the Dashboard browser into a Node.js server and synchronize all browser clients through Socket.IO.

**Implemented:**
- Added shared TypeScript contracts in shared/types.ts.
- Added Node.js + TypeScript backend and HTTP health/snapshot endpoints.
- Added Socket.IO server; Dashboard and Game Display connect independently.
- Replaced active BroadcastChannel transport with server snapshots.
- Added SimulationAdapter and routed demo commands through the same GameEngine pipeline.
- Added server-authoritative JOIN/ATTACK/HEAL/DEFEND/GIFT logic.
- Added individual player HP/shield, balanced roles and per-action cooldowns.
- Added Boss single-target attack every 5 seconds and Hắc Ám Nova every third attack.
- Added serial queue, duplicate event protection, global rate limit and structured JSON logs.
- Added 13 unit/integration tests, including a two-client Socket.IO integration test.
- Updated Vite proxy and concurrent dev scripts.

**Verification:**
- GitHub Actions run [41766473845](https://github.com/thanhtran2005isme-art/GameLiveTikTok/actions/runs/41766473845) on the current repository tree (MVP 2 code from [18c4bda](https://github.com/thanhtran2005isme-art/GameLiveTikTok/commit/18c4bda101e2c9c0ae0bd8f99f4757cfb64ebfca)):
  - npm install: Passed.
  - npm test: 13 passed, 0 failed.
  - npm run typecheck: Passed.
  - npm run build: Passed.
- Manual Windows/browser and TikTok LIVE Studio capture: not yet verified.

**Documentation commits:**
- [43156d9](https://github.com/thanhtran2005isme-art/GameLiveTikTok/commit/43156d996a1157c203c31b92fd6b83b20ea311a4) — MVP 2 handoff, status, roadmap and technical docs.
- [eb1b5cb](https://github.com/thanhtran2005isme-art/GameLiveTikTok/commit/eb1b5cbcaf785ea20dd61342b218f25e6b1cd9fe) — clarify implemented vs planned technology stack in README.

**Important limitation:**
- Game state is in memory.
- Backend binds to 127.0.0.1 and has no admin authentication.
- Real TikTok events are not connected.

**Next:** user runs MVP 2 locally and verifies two-window synchronization, Boss attacks and LIVE Studio capture. After that proceed to MVP 3 TikTok adapter.

## 2026-11-04 — Session 02: Documentation and handoff system

**Goal:** make the repository understandable to a new developer or AI agent after a context switch.

**Changes:**
- Added docs index and folder conventions.
- Added NEXT_STEPS as the first-read handoff.
- Added PROJECT_STATUS and ROADMAP.
- Added CHANGELOG and DEVELOPMENT_LOG.
- Added DECISIONS and ARCHITECTURE.
- Added GAME_DESIGN, UI_LAYOUT and TIKTOK_INTEGRATION.
- Added session-log template and root AGENTS.md.
- Updated MVP-1 and root README links.

**Commits:**
- [f37cb5d](https://github.com/thanhtran2005isme-art/GameLiveTikTok/commit/f37cb5db437c4e5b1a075ee39f9048df499d5aec) — handoff, project status and roadmap.
- [df53a43](https://github.com/thanhtran2005isme-art/GameLiveTikTok/commit/df53a436ccd31da6f5b9d4528d8e278ef51827c0) — history, decisions, technical guides, MVP-1 and README links.

**Runtime changes:** none. This session only changes documentation.

**Next:** user verifies local MVP on Windows; then fix match lifecycle and add game-rule tests.

## 2026-11-04 — Session 01: Product definition and MVP 1 scaffold

**Goal:** start a web-based Boss Battle LIVE game for TikTok LIVE Studio.

**Product/technical direction:**
- Browser game runs locally on the streamer's PC.
- Viewers do not install a game; they watch and interact through TikTok.
- Game display is landscape 16:9 and separate from the streamer Dashboard.
- Use React + Vite + TypeScript + Phaser 3.
- Build Simulation Mode before connecting TikTok.

**Implemented:**
- Dashboard at / and Game Display at /game.
- Phaser Boss Arena demo.
- Boss HP, timer, team status bars and placeholder avatars.
- JOIN / ATTACK / HEAL / DEFEND / GIFT simulation.
- Feed and demo leaderboard.
- BroadcastChannel synchronization.
- GitHub Actions workflow for typecheck and build.

**Verification:**
- GitHub Actions run [41762944990](https://github.com/thanhtran2005isme-art/GameLiveTikTok/actions/runs/41762944990): dependency installation, TypeScript typecheck and production build passed.
- Windows browser and TikTok LIVE Studio capture have not been manually verified.

**Commits:**
- [19b361f](https://github.com/thanhtran2005isme-art/GameLiveTikTok/commit/19b361f5af84cb503127f54a708e5ee680311fa2)
- [09e73da](https://github.com/thanhtran2005isme-art/GameLiveTikTok/commit/09e73da60b66fd342883ee3dcbb0b7efcfcb09ad)
- [c049116](https://github.com/thanhtran2005isme-art/GameLiveTikTok/commit/c049116ace44458182f0795f2b67fd36e1141946)

**Next:** validate local run, fix state transitions, add unit tests, then implement backend.


## 2026-11-06 — Session 10: Two factions and shared Zoro fighter roster

**Goal:** split LIVE gift interaction into two opposing viewer factions while reusing the current Zoro model for all Player fighters.

**Implemented:**
- Added distinct PLAYER and BOSS faction member records. PLAYER/P/JOIN creates a combat fighter; BOSS/B creates a supporter only.
- Faction selection locks for the round. Cross-faction joins are rejected.
- Split team Energy into Player Energy and Boss Energy. Simulated GIFT adds 20 Energy and contribution points to the sender's selected faction.
- Player Energy at 100 triggers TEAM ULTIMATE (up to 2,500 Boss damage); Boss Energy at 100 triggers Hắc Ám Nova (35 raw damage to all living Player fighters before individual shields).
- Added supporter rankings for both factions and two separate energy bars in Dashboard/Game Display.
- Added `characterId` to Player fighters and a reusable `characterModels.ts` registry. All current fighters map to `zoro`.
- Replaced procedural Player avatar bodies with up to six independently animated Spine Zoro fighters. Boss supporters do not render as combat fighters; all Player records remain server-side even when outside the visible six.
- Added unit tests for side selection, faction lock, side-specific gifts and both ultimate effects, plus a Socket.IO end-to-end faction command test.

**Verification:** pending GitHub Actions for unit/integration tests, TypeScript typecheck and production build. Six concurrent Spine instances and LIVE Studio compositing still require manual browser verification.

**Next:** complete CI; test PLAYER/P and BOSS/B comments, gift energy on both sides, ultimate thresholds, round reset and six Zoro characters in `/game`.
