## 2026-11-09 — P2 / MVP 3 TikTok adapter foundation
- Added a separate TikTok input adapter and shared chat command parser; recognized comments enter the existing GameEngine path.
- Added nested CHAT/LIKE/GIFT normalization, stable platform IDs, event dedupe, LIKE milestones and completed GIFT streak accounting.
- Added bounded reconnect, safe status/error broadcasts, health diagnostics and Dashboard connect/disconnect controls.
- Kept Simulation Mode independent and usable when TikTok is offline.
- Kept real gift Energy mapping disabled until a per-gift balance is approved.
- Connector v2.5.0 remains an optional dynamic runtime package due AGPL-3.0-only license review; no dependency or lockfile change.

## 2026-11-09 — P1 visual polish
- Enlarge Spine fighters 1.5x, with a compact 1.2x scale for 5–6 fighter rows while anchoring the feet.
- Move individual HP/name/role HUD to the head area and fit compact labels to narrow lanes.
- Reduce the center X emblem and orbit decoration.
- Constrain and center the 16:9 display against viewport width and height; wrap caption safely.

## 2026-11-09 — MVP 2.6 FE P1
- Server-authoritative HEAL/DEFEND support events and target-bound VFX.
- Ordered per-fighter animation queues for combat and Ultimate with terminal-state priority; buffer flushes after Spine load.
- Mirrored red faction models; added living-priority roster rotation when more than 6 fighters join.
- Cleaner live HUD and post-match scoreboard including Gift contributions.
- Tests increased to 34. CI typecheck/build passed; visual tests require manual inspection.

## 2026-11-09 — MVP 2.6 symmetric two-faction PvP
- Both Player and Boss joins create full 100-HP Zoro fighters.
- Equal role-based PvP damage, skills, cooldowns, heals, shields, target selection and auto-combat.
- Both factions receive +20 Energy per simulated Gift and activate the same 24-damage-per-opponent Ultimate.
- Victory by elimination or higher team-HP percentage at timeout, including DRAW.
- Mirrored Game Display: up to six Zoro fighters per faction, independent HP and Energy bars, centered neutral VS arena.
- Simulation Mode alternates bot sides; updated tests and Socket.IO integration.
- Draft PR #1 passed 22 tests, typecheck and production build. Browser/GPU/LIVE Studio manual verification pending.

## 2026-11-06 — Two-faction gift battle and shared Zoro fighter model
- Split viewers into PLAYER and BOSS factions. PLAYER/P/JOIN creates a fighter; BOSS/B creates a supporter only.
- Lock faction selection for the current round and reject cross-faction switching.
- Added separate Player/Boss Energy meters, side-specific simulated gifts, contributor points and supporter rankings.
- Player Energy at 100 triggers TEAM ULTIMATE (up to 2,500 Boss damage); Boss Energy at 100 triggers Hắc Ám Nova against all living Player fighters.
- All Player fighters now use the shared Zoro/Hero 69 model through a reusable character model registry; up to six separate animated fighters render at once.
- Added faction rules, effect, parser and Socket.IO integration test coverage. Real TikTok LIVE gifts remain unconnected; browser/LIVE Studio visual and performance checks are pending.

# Changelog

## 2026-11-04 — Zoro Spine Animation Test Gallery
- Added standalone `/zoro-test` route plus a Dashboard shortcut.
- Added direct browser controls for all 14 Hero 69 animations, grouped by basic, combat and skill clips.
- Added loop / play-once toggle, replay, current animation metadata and loading/error states.
- Reused the existing Spine 3.8 player and Vite asset routes; no gameplay logic or original source assets changed.
- Manual visual validation of the legacy Spine 3.8.75 export remains pending.


## 2026-11-04 — TikTok-style text comment simulator
- Added a LIVE-like Dashboard comment input, viewer nickname and local chat history.
- Server recognizes JOIN/A/S/H/D/GIFT and common Vietnamese/English aliases at the start of a comment.
- Recognized commands use stable nickname-based simulation identities and pass through GameEngine; ordinary chat is shown as ignored; rejected commands display the server response.
- Retained direct action buttons under a collapsed quick-test section.
- Added parser, adapter and Socket.IO integration tests.

## 2026-11-04 — Disable unused Phaser Web Audio
- Configured the Phaser game with `audio.noAudio: true` because the current arena has no sound assets or sound effects.
- Avoids creating an unused Web Audio `AudioContext`, which can otherwise produce suspend/resume errors around browser game teardown.
- Added runtime troubleshooting notes for Socket.IO 502, direct backend health checks and Windows port 3001 inspection.
- Socket.IO 502 still requires the backend to be running; this code change does not mask or bypass a failed backend process.


## 2026-11-04 — Explicit Simulation Mode for local LIVE testing
- Added a dedicated Dashboard mode panel: Simulation Mode is usable now; TikTok LIVE is clearly marked not connected.
- Added a configurable pool of 3/6/9/12 stable virtual viewers. Enabling simulation creates viewers through JOIN.
- Added timed simulated chat events every 2.5 seconds while BATTLE is active, rotating ATTACK, SKILL, HEAL, DEFEND and GIFT through the normal GameEngine command pipeline.
- Added start/stop controls and a real-time simulation status event shared by Dashboard and Game Display clients.
- Added simulation status to /api/health; local simulation needs no TikTok account, token or cookie.
- Added Socket.IO handlers for Simulation Mode start/stop, broadcasts status to all clients, and exposes mode state through /api/health. Added a two-client integration test for enabling/disabling the simulator.
- Final CI run [41793164950](https://github.com/thanhtran2005isme-art/GameLiveTikTok/actions/runs/41793164950) passed 20/20 tests, typecheck and production build. Browser visual verification is still pending.


## 2026-11-04 — Server-authoritative automatic combat
- Added automatic attack and skill schedules to each joined fighter when the battle starts; new joiners during BATTLE are scheduled automatically too.
- Role attack cadence: Warrior 2.7 s, Guardian 3.0 s, Healer 3.2 s. First skill triggers after 5.5 s, then each 8 s cooldown.
- Auto-combat is executed by the backend ticker and does not depend on pressing ATTACK/SKILL or receiving new viewer commands.
- Added a bounded combat event stream preserving actor/action/damage for multiple fighters attacking during one server tick; Phaser animates each event independently.
- Dashboard displays AUTO-COMBAT status while a battle is active.
- Added rules tests for unattended attacks, automatic skills and multiple fighters acting in one tick.
- CI run [41791844486](https://github.com/thanhtran2005isme-art/GameLiveTikTok/actions/runs/41791844486) passed 17 tests, TypeScript typecheck and production build; manual browser/LIVE Studio checks remain pending.


## 2026-11-04 — Active player combat and role skills
- Added server-authoritative SKILL with role-based damage (Warrior 1,100; Guardian 900; Healer 780) and an 8-second player cooldown.
- Added Dashboard SKILL simulation control and `S / SKILL` viewer guidance.
- Phaser now detects the player whose damage increased, moves that fighter from formation to the Boss, plays role-specific ATTACK/SKILL effects and returns the fighter to formation.
- Added Boss hit flash/shake, impact sparks and floating damage numbers.
- Moved the Zoro Spine overlay left to avoid covering the Boss combat area.
- Added rules and Socket.IO integration coverage for SKILL. CI run [41788323754](https://github.com/thanhtran2005isme-art/GameLiveTikTok/actions/runs/41788323754) passed tests, typecheck and production build; browser visual validation is still pending.


Notable committed changes. Detailed work-session notes are in [DEVELOPMENT_LOG.md](DEVELOPMENT_LOG.md).

## 2026-11-04

### Fix attempt — Spine 3.8.75 JSON compatibility
- Confirmed the official Spine 3.8 runtime explicitly rejects editor version 3.8.75 during JSON parsing.
- Confirmed Hero_69.json has no IK, transform or path constraints and no animation IK timelines.
- Bypassed the JSON version rejection only for this bundled Hero 69 path; kept the binary skeleton guard unchanged.
- Stop the Spine render loop after a load/parse error to avoid repeated console spam.
- This is a compatibility attempt, not a clean re-export; re-export from Spine 3.8.76+ remains preferred. Browser visual validation is pending.


### Zoro Hero 69 — first Spine asset integration
- Reused the existing Spine 3.8.75 skeleton JSON, atlas and all four atlas-page PNGs from the repository's 69/ source folder without modifying the Unity exports.
- Added the official Spine 3.8 WebGL Player runtime and its license notice. It renders on a transparent WebGL canvas above the Phaser arena because the official 3.8 runtime branch does not include a Phaser backend.
- Added development asset serving and production asset emission under assets/zoro/.
- Mapped JOIN, ATTACK, HEAL, DEFEND, GIFT, team damage, VICTORY and DEFEAT to existing model animations.
- Build/CI and browser visual checks remain pending; the character is not yet visually verified.


### Windows developer launcher
- Added root `run.bat` for one-click startup of Vite frontend and Node.js backend.
- Launcher checks supported Node.js versions, installs dependencies when required, and runs the existing `npm run dev` orchestration.
- Updated README and handoff instructions. Manual Windows execution is still pending user verification.

### MVP 2 — Authoritative backend and realtime
- Added Node.js + TypeScript backend and typed Socket.IO contracts.
- Added HTTP health and snapshot endpoints.
- Connected Dashboard and Game Display as separate Socket.IO clients.
- Replaced the active BroadcastChannel state transport.
- Added SimulationAdapter and server-owned GameEngine.
- Added individual player HP/shield, three roles and per-action cooldowns.
- Added Boss regular attack and Hắc Ám Nova.
- Added serial event queue, event ID deduplication, global rate limit and structured logs.
- Added 13 unit/integration tests, including two-client realtime synchronization.
- GitHub Actions run [41766084807](https://github.com/thanhtran2005isme-art/GameLiveTikTok/actions/runs/41766084807) passed install, 13 tests, typecheck and production build.

### MVP 1 — Local browser prototype
- Added React + Vite + TypeScript and Phaser 3.
- Added Dashboard and separate /game display.
- Added Boss arena and initial simulation interactions.
- The original BroadcastChannel sync was superseded by Socket.IO in MVP 2.

### Documentation and handoff system
- Added docs index, current status, next steps and roadmap.
- Added architecture/product decisions, game design, UI layout and TikTok integration notes.
- Added session-log template and root AGENTS.md for AI coding agents.

### Documentation commits
- [43156d9](https://github.com/thanhtran2005isme-art/GameLiveTikTok/commit/43156d996a1157c203c31b92fd6b83b20ea311a4) — MVP 2 handoff, status, roadmap and technical docs.
- [eb1b5cb](https://github.com/thanhtran2005isme-art/GameLiveTikTok/commit/eb1b5cbcaf785ea20dd61342b218f25e6b1cd9fe) — clarify implemented vs planned stack.

### Commit references
- [18c4bda](https://github.com/thanhtran2005isme-art/GameLiveTikTok/commit/18c4bda101e2c9c0ae0bd8f99f4757cfb64ebfca) — MVP 2 test fixes; CI green.
- [c70450e](https://github.com/thanhtran2005isme-art/GameLiveTikTok/commit/c70450e14c08ad88d04d36fc81a931fcf3d5337e) — Boss Nova and structured logs.
- [af7770e](https://github.com/thanhtran2005isme-art/GameLiveTikTok/commit/af7770ef1825fe8bc599b0f0b038b695b7605043) — Socket.IO integration test.
- [ac68e62](https://github.com/thanhtran2005isme-art/GameLiveTikTok/commit/ac68e627855a6c57b23820c79762d705a7691748) — frontend connects to backend.
- [b732d14](https://github.com/thanhtran2005isme-art/GameLiveTikTok/commit/b732d146d09269ab6f065664fb2da6425950772c) — authoritative engine and Socket.IO server.
- [56e385a](https://github.com/thanhtran2005isme-art/GameLiveTikTok/commit/56e385ad62490cf3eb3a3c42350a27bc645dc460) — initial product vision README.
