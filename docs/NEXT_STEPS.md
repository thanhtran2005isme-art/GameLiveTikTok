# Next steps — Tarot LIVE

> Continue on `tiktok-live-game-2`. Keep `main` unchanged.

## Current baseline

- Queue: `server/src/tarot/QueueManager.ts`.
- Deck: `server/src/tarot/TarotDeck.ts`.
- Reading engine: `server/src/tarot/ReadingEngine.ts`.
- Session: `server/src/tarot/TarotSession.ts`.
- Dashboard: `src/tarot/TarotDashboard.tsx`.
- Live overlay: `src/tarot/TarotLiveOverlay.tsx`.
- Card art: `public/assets/tarot/cards/` (78 local Pamela-A WebP images).
- Runtime supports local Simulation Mode and an explicitly initiated TikTok LIVE telemetry connection.

## P0 — Queue Manager complete

- [x] FREE FIFO, paid tier ordering and 2:1 fairness.
- [x] Gift upgrades, accumulation and pending credits.
- [x] Unlimited requests per viewer and event deduplication.
- [x] Active ticket lifecycle and tests.

## P1 — Tarot deck and ReadingEngine complete

- [x] 78 cards: 22 Major and 56 Minor Arcana (14 per suit).
- [x] Vietnamese/English names and individual Rider–Waite–Smith keywords and meanings for both orientations of all 78 cards.
- [x] 78 classic local Rider–Waite–Smith card faces.
- [x] Secure no-repeat draw and independent orientation.
- [x] FREE/PRIORITY 3-card and PREMIUM 5-card spreads.
- [x] Topic-specific positions and interpretation for six topics.

## P2 — Simulation Mode complete

- [x] Comment registration with nickname, topic and question.
- [x] Gift simulation with 1, 5, 10, 20 and 50 coin values plus repeat count.
- [x] Server maps gifts to tiers through QueueManager.
- [x] Stable synthetic user ID derived from nickname for simulation.
- [x] Server-authoritative TarotSession combines QueueManager and ReadingEngine.
- [x] Socket.IO events for comments, gifts, admin actions and snapshots.
- [x] Two queues shown separately in the Dashboard.
- [x] Next, Reveal Next and Finish controls.
- [x] 9:16 overlay receives snapshots and reveals only the cards authorized by the server.
- [x] Tests cover gift upgrades, pending credit, repeat gifts, active-reading immutability and reveal progression.
- [x] Full CI: [run 52700683366](https://github.com/thanhtran2005isme-art/GameLiveTikTok/actions/runs/52700683366), 96/96 tests, typecheck, production build, startup smoke and Windows launcher smoke passed.

## P3 — 3D host

1. [x] Add a host stage to `/tarot-live` without changing the server session contract.
2. [x] Reuse the existing Hero_69 Spine 2D model as a temporary character fallback; map idle/start/deal to existing clips.
3. [x] Add a perspective deck prop, table, card travel and 3D flip presentation using CSS transforms.
4. [x] Trigger one deal/flip sequence for each server reveal increment.
5. [x] FREE/PRIORITY render three cards; PREMIUM renders five.
6. [x] Preserve an illustrated fallback if the Spine assets fail to load.
7. [x] Create original Three.js character with articulated mesh joints and GLB export.
8. [x] Build Madame Luna with sculpted features, skinned sleeves, articulated fingers and seven motion clips.
9. [x] Check the preview and 9:16 overlay in Chrome/WebGL.
10. [ ] Verify capture and runtime performance in TikTok LIVE Studio.
11. [x] Integrate the selected Grab3D Mrs. Claus rig on both Tarot routes and adapt the existing deal cues to its wrists.
12. [x] Add finger skin weights, blink and speech shapes, and revise the deck and hand paths for the three- and five-card spreads.
13. [x] Lead the turn with the hand and add locally generated Vietnamese narration for greetings and revealed readings.

## P4 — TikTok LIVE integration

### P4.1 — Connection and event telemetry

- [x] Pin `tiktok-live-connector@2.4.0` (MIT) for Node 22 compatibility.
- [x] Add Dashboard connect/disconnect controls for `@username` or LIVE URL.
- [x] Receive CHAT, GIFT, MEMBER, ROOM_USER, LIKE, FOLLOW and SHARE.
- [x] Normalize TikTok user ID, username, nickname and avatar URL.
- [x] Display live viewer count and recent event feed.
- [x] Disable initial backlog processing to avoid replaying old comments/gifts.
- [x] Deduplicate events and process gift streaks only on final repeatEnd.
- [x] Add bounded reconnect and stop on streamEnd/manual disconnect.
- [x] Keep P4.1 telemetry-only; do not create Tarot tickets or upgrade queues yet.
- [x] Add fake-connection unit and Socket.IO integration tests.
- [x] CI: [run 52944405545](https://github.com/thanhtran2005isme-art/GameLiveTikTok/actions/runs/52944405545), 126/126 tests, typecheck, production build, startup smoke and Windows launcher smoke passed.
- [ ] Test against the owner's actual LIVE room; verify avatar availability, comments, gift payloads and viewer count.
- [ ] Refresh and commit `package-lock.json` after running `npm install` with the pinned connector.

### P4.2 — Comment parser

- [x] Parse all six Vietnamese topics, accent-insensitive commands and existing English aliases.
- [x] Use stable real platform IDs, not nicknames; reject requests without stable message and room IDs.
- [x] Apply 5-second per-user cooldown and transport/domain event deduplication.
- [x] Send accepted requests through the server-only `TarotSession.addLiveComment()` entry point; retain ordinary chat.
- [x] Show queued/ignored/rejected outcomes and counters in Dashboard.
- [x] Add parser, adapter and Socket.IO integration tests.
- [ ] Verify with actual TikTok LIVE room.

### P4.3 — Gift mapping

- [x] Normalize final gift packets, validate ID/type/amount/repeat count and use stable room/sender/gift-scoped dedupe keys.
- [x] Map real gifts via TarotSession and existing QueueManager; apply pending credit when no request waits.
- [x] Display applied, pending, upgraded and rejected gift outcomes and counters.
- [x] Add fake connector tests for 1/9/10 thresholds, active-reading immutability, pending credit, duplicate combo, reconnect, invalid payloads and fairness.
- [ ] Verify real TikTok gift payloads and internal unit mapping in a controlled LIVE before production use.

### P4.4 — Automatic reading runner

- [x] Add server-owned AUTO/MANUAL, pause/resume and a single ready overlay lease.
- [x] Coordinate personalized greeting, shuffle, one-card deal, full narration and close.
- [x] Validate owner socket, reading ID, step ID, phase and revealed count for each acknowledgement.
- [x] Stop on timeout, voice failure or overlay loss; preserve active ticket for manual recovery.
- [x] Keep manual controls and server guard against conflicting actions.
- [x] Add runner, voice route and fake Socket.IO tests.
- [ ] Verify real browser animation/audio and controlled TikTok LIVE.

### P4.5 — Production readiness

- Persist queue/history and pending gift credit.
- Add operator authentication before exposing admin controls outside localhost.
- Validate restart recovery, reconnect and stream-end behavior.
- Confirm connector license/provider terms and operational reliability before public commercial deployment.

## Zorin OS

```bash
cd ~/GameLiveTikTok
git branch --show-current
git status --short
npm install
npm test
npm run typecheck
npm run build
```

P4.2 CI: [run 52973174376](https://github.com/thanhtran2005isme-art/GameLiveTikTok/actions/runs/52973174376) on `d4e36dc` passed 131/131 tests, TypeScript, production build, development startup smoke and Windows launcher smoke. Fake connector payloads only; real TikTok LIVE and browser UI validation remain pending.

P4.3 CI: [run 52974924530](https://github.com/thanhtran2005isme-art/GameLiveTikTok/actions/runs/52974924530) on `132e5d8` passed 137/137 tests, TypeScript, production build and development startup smoke. Windows launcher smoke passed. Real TikTok LIVE payloads and browser UI still require validation.

## P4.4 — Automatic Reading Runner (2026-12-31)

P4.4 adds a server-owned TarotAutoRunner. Default MANUAL; enable AUTO from Dashboard only when no manual reading is active. Open /tarot-live and enable Luna voice to claim a single overlay lease; AUTO waits for that ready overlay and a queued ticket. Phases PREPARE (personalized greeting/question and shuffle), DEAL (one authorized card at a time), PRESENT (all revealed reading sentences), CLOSE (closing animation) require completion acknowledgement from the owner socket with exact reading ID, step ID, phase and authorized count. Duplicate, stale, wrong-socket and invalid acknowledgements cannot advance. PAUSE lets the current step finish but does not issue another step until RESUME. On voice failure, overlay loss or timeout (120s prepare, 45s deal/close, 600s narration), AUTO pauses with the active ticket preserved; switch MANUAL to recover explicitly. Manual Next/Reveal/Finish are server-blocked in AUTO, including paused mode. No timed fallback silently marks a reading complete. Queue order, gifts, fairness and random card selection stay unchanged. Narration requires enabled browser audio and local VAIS1000; actual browser/WebGL/audio and real LIVE verification are pending. The lease is coordination, not authentication; localhost only.

P4.4 CI: [run 52976626948](https://github.com/thanhtran2005isme-art/GameLiveTikTok/actions/runs/52976626948) on `58dbb82` passed 144/144 tests, TypeScript, production build, development startup smoke and Windows launcher smoke. Runner and fake socket acknowledgements verified; real browser/WebGL animation, audio playback, OBS and TikTok LIVE are not verified. Animation completion uses the existing stage cue-duration timers plus actual narration promise completion; no server time-based advancement on missing acknowledgements.
