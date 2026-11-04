# Roadmap

## MVP 1 — Local playable prototype
**Goal:** run a demo battle in the browser and capture it.
- [x] React + Vite + TypeScript.
- [x] Phaser 3.
- [x] Dashboard and /game display.
- [x] Boss arena and placeholder avatars.
- [x] Simulation actions.
- [x] CI typecheck/build.
- [ ] User confirms Windows local run.
- [ ] User confirms TikTok LIVE Studio capture.

**Gate:** local run and two-window sync are verified by the user.

## MVP 2 — Game rules and realtime backend
- [ ] Extract game rules into testable modules.
- [ ] Individual player HP.
- [ ] Boss auto attack and skill cycle.
- [ ] Role skills and cooldowns.
- [ ] Node.js + TypeScript backend.
- [ ] Socket.IO state/event transport.
- [ ] Simulation Adapter through the same event pipeline.
- [ ] Queue, dedupe, rate limit and structured logs.

**Gate:** multiple clients receive the same server-owned match state.

## MVP 3 — TikTok LIVE adapter
- [ ] Verify connector release, protocol behavior and license.
- [ ] Create adapter independent from game rules.
- [ ] Map CHAT commands.
- [ ] Batch LIKE progress and milestones.
- [ ] Map GIFT and handle streaks.
- [ ] Add optional follow/member/viewer events only where payloads are verified.
- [ ] Reconnect, event dedupe and queue overflow policy.
- [ ] Test using a LIVE session controlled by the developer.

**Gate:** real events work in a controlled test; Simulation Mode remains usable.

## MVP 4 — Gameplay content and effects
- [ ] Character sprites and animations.
- [ ] Boss phases and skills.
- [ ] Attack, hit, heal, shield and gift effects.
- [ ] Result screen and MVP awards.
- [ ] Multiple Bosses and arenas.
- [ ] Configurable gift/command presets.
- [ ] Load and event-flood tests.

**Gate:** streamer can run several rounds in one LIVE session without manual resets or confusing UI.

## MVP 5 — Operations and expansion
- [ ] Match history.
- [ ] Returning-player statistics.
- [ ] Per-streamer configuration.
- [ ] Config backup/restore.
- [ ] Diagnostics and structured logging.
- [ ] Performance and reconnect hardening.
- [ ] Policy/license review before commercial distribution.

## Order of work
- Do not polish production art before core gameplay works.
- Do not integrate TikTok before the Simulation Adapter and event pipeline are stable.
- Viewer count is not player count; JOIN creates a combat profile.
- CI build success is not a substitute for manual gameplay verification.
