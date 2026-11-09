# Roadmap

> **Current runtime decision (2026-11-09): Simulation Mode only.** TikTok LIVE API connection is deferred until the owner explicitly requests it. TikTokAdapter source/tests remain as dormant future work; no connector package or runtime wiring is active.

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

## MVP 3 — TikTok LIVE adapter foundation (implemented; runtime deferred)

- [x] Review TikTok-Live-Connector v2.5.0, Node compatibility, modern event schema and AGPL-3.0-only license; package installation remains a license gate.
- [x] Build a TikTokAdapter independent from SimulationAdapter and GameEngine rules.
- [x] Normalize CHAT commands to GameCommandRequest and submit through GameEngine.
- [x] Aggregate LIKE totals into configurable telemetry milestones (no unapproved gameplay reward).
- [x] Handle cumulative GIFT streak packets and count only the completed streak once; Energy mapping remains deferred.
- [ ] Add follow/member/viewer only after payload and product behavior are verified.
- [x] Add bounded reconnect, event dedupe, existing GameEngine queue/rate-limit reuse and safe diagnostics.
- [ ] Resume runtime wiring only after a new explicit owner request and license/provider review.

**Current gate:** keep Simulation Mode as the only active input source. Do not install a connector or test a real LIVE session in this phase.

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
- Do not resume TikTok integration until the owner explicitly requests it; continue validating Simulation Mode.
- Viewer count is not player count; JOIN creates a combat profile.
- CI build success is not a substitute for manual Windows/LIVE Studio verification.
