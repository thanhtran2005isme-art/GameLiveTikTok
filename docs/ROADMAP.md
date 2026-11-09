# Roadmap

## MVP 1 — Local browser prototype

- [x] React + Vite + TypeScript.
- [x] Phaser 3.
- [x] Dashboard and separate /game display.
- [x] Boss arena and placeholder avatars.
- [x] Initial simulation actions and 16:9 capture surface.
- [x] CI typecheck/build.
- [x] Superseded the browser-only state transport in MVP 2.

## MVP 2 — Authoritative game backend and realtime

- [x] Extract game rules into server-side modules.
- [x] Individual player HP and shield.
- [x] Warrior, Healer and Guardian roles.
- [x] Boss auto attack and Hắc Ám Nova cycle.
- [x] Role actions and per-action cooldowns.
- [x] Node.js + TypeScript backend.
- [x] Socket.IO server and shared typed contracts.
- [x] Dashboard and Game Display connect independently to the same server.
- [x] SimulationAdapter uses the same GameEngine command path.
- [x] Serial queue, duplicate event protection, global rate limit and structured logs.
- [x] Unit tests and two-client Socket.IO integration test.
- [x] GitHub Actions install, tests, typecheck and production build.
- [ ] User confirms local Windows run.
- [ ] User confirms capture in TikTok LIVE Studio.

**CI gate:** passed in [run 41766084807](https://github.com/thanhtran2005isme-art/GameLiveTikTok/actions/runs/41766084807).  
**Manual gate:** still waiting for user's local verification.

## MVP 2.6 — Symmetric two-faction PvP
- [x] Two real Zoro fighter teams, symmetric HP/roles/skills/cooldowns/Ultimate and win rules.
- [x] Render up to six fighters per side with independent HP/Energy.
- [x] CI tests/typecheck/build passed for Draft PR #1.
- [ ] Confirm browser/Spine WebGL and TikTok LIVE Studio capture at 16:9.
- [ ] Validate GPU performance with twelve Spine instances and balance with uneven teams.

## MVP 3 — TikTok LIVE adapter

- [ ] Verify connector release, protocol behavior and license.
- [ ] Create TikTok adapter independent from game rules.
- [ ] Map CHAT commands to JOIN / ATTACK / HEAL / DEFEND.
- [ ] Batch LIKE progress and milestones.
- [ ] Map GIFT and handle streak completion without double counting.
- [ ] Add follow/member/viewer only where payloads are verified.
- [ ] Add reconnect, dedupe, queue policies and safe logs.
- [ ] Test using a LIVE session controlled by the developer.

**Gate:** real LIVE events are processed once, connector failure is visible, and Simulation Mode remains usable.

## MVP 4 — Gameplay content and livestream effects

- [ ] Production character sprites and animations.
- [ ] Boss phases and more skills.
- [ ] Attack, hit, heal, shield and gift effects.
- [ ] Result screen and MVP awards.
- [ ] More Bosses and arenas.
- [ ] Configurable gift/command presets.
- [ ] Load and event-flood tests.

## MVP 5 — Operations and expansion

- [ ] Persistent match history.
- [ ] Returning-player statistics.
- [ ] Per-streamer configuration.
- [ ] Config backup/restore.
- [ ] Admin authentication/authorization before network exposure.
- [ ] Diagnostics and performance hardening.
- [ ] Policy/license review before commercial distribution.

## Order of work

- Do not polish production art before core gameplay is stable.
- Do not integrate TikTok before the event adapter is isolated and simulation is reliable.
- Viewer count is not player count; JOIN creates a combat profile.
- CI build success is not a substitute for manual Windows/LIVE Studio verification.
