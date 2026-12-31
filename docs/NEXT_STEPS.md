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
- Runtime uses manually initiated TikTok LIVE input; simulated Tarot input is restricted to internal tests.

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

### P4.5 — Persistence and production readiness

- [x] Local SQLite checkpoint, accepted events, pending credits, viewer IDs/nicknames, gift journal and completed readings.
- [x] Restore active reading and reveal count, fairness and ID counters after restart.
- [x] Preserve mode preference with safe paused AUTO recovery.
- [x] Transaction rollback and stale-writer tests; server restart integration test.
- [x] Dashboard history and loopback-only runtime guard.
- [ ] Remote operator authentication, retention/deletion and backup automation before exposing beyond localhost.
- [ ] Long-running load and abrupt termination/power-loss validation.

### P4.6 — Real LIVE Testing

- [ ] Validate actual TikTok chat/gift payloads and counts.
- [ ] Validate browser AUTO, WebGL, voice playback and TikTok LIVE Studio capture on Windows.


## Windows

```powershell
# Open the repository folder on Windows
git branch --show-current
git status --short
npm.cmd install
npm.cmd test
npm.cmd run typecheck
npm.cmd run build
```

P4.2 CI: [run 52973174376](https://github.com/thanhtran2005isme-art/GameLiveTikTok/actions/runs/52973174376) on `d4e36dc` passed 131/131 tests, TypeScript, production build, development startup smoke and Windows launcher smoke. Fake connector payloads only; real TikTok LIVE and browser UI validation remain pending.

P4.3 CI: [run 52974924530](https://github.com/thanhtran2005isme-art/GameLiveTikTok/actions/runs/52974924530) on `132e5d8` passed 137/137 tests, TypeScript, production build and development startup smoke. Windows launcher smoke passed. Real TikTok LIVE payloads and browser UI still require validation.

## P4.4 — Automatic Reading Runner (2026-12-31)

P4.4 adds a server-owned TarotAutoRunner. Default MANUAL; enable AUTO from Dashboard only when no manual reading is active. Open /tarot-live and enable Luna voice to claim a single overlay lease; AUTO waits for that ready overlay and a queued ticket. Phases PREPARE (personalized greeting/question and shuffle), DEAL (one authorized card at a time), PRESENT (all revealed reading sentences), CLOSE (closing animation) require completion acknowledgement from the owner socket with exact reading ID, step ID, phase and authorized count. Duplicate, stale, wrong-socket and invalid acknowledgements cannot advance. PAUSE lets the current step finish but does not issue another step until RESUME. On voice failure, overlay loss or timeout (120s prepare, 45s deal/close, 600s narration), AUTO pauses with the active ticket preserved; switch MANUAL to recover explicitly. Manual Next/Reveal/Finish are server-blocked in AUTO, including paused mode. No timed fallback silently marks a reading complete. Queue order, gifts, fairness and random card selection stay unchanged. Narration requires enabled browser audio and local VAIS1000; actual browser/WebGL/audio and real LIVE verification are pending. The lease is coordination, not authentication; localhost only.

P4.4 CI: [run 52976626948](https://github.com/thanhtran2005isme-art/GameLiveTikTok/actions/runs/52976626948) on `58dbb82` passed 144/144 tests, TypeScript, production build, development startup smoke and Windows launcher smoke. Runner and fake socket acknowledgements verified; real browser/WebGL animation, audio playback, OBS and TikTok LIVE are not verified. Animation completion uses the existing stage cue-duration timers plus actual narration promise completion; no server time-based advancement on missing acknowledgements.

## P4.5 — SQLite persistence (2026-12-31)

P4.5 local persistence: Node 22.13+ (22.x) or 24+ built-in node:sqlite. Runtime opens data/tarot.sqlite by default (TAROT_DB_PATH override); createGameServer without a path stays in-memory for isolated tests. Single backend writer, WAL, synchronous FULL, versioned checkpoint and optimistic revision check. Each accepted request/gift and start/reveal/finish commits the checkpoint and relevant journal/history in one transaction before returning success. Failed writes roll back the in-memory mutation and return STORAGE_ERROR; restart the backend after storage errors or writer conflicts. Preserves both queues, pending balances, ticket sequences, fairness counter, accepted event IDs, active cards/orientations and authorized reveal count, last completed reading, completed count, accepted-gift journal, completed readings and participant IDs/nicknames. Normal chat, avatars and full viewer roster are not stored. The checkpoint contains growing accepted IDs and is rewritten per mutation; this is a single-process MVP, not a high-throughput multi-instance database. AUTO/MANUAL preference persists, but AUTO always restores paused with no overlay lease. If a reading was active, switch MANUAL and finish the preserved spread; otherwise explicitly resume after enabling overlay voice. Does not persist audio playback time or claim exact-once narration. Dashboard loads the last 20 readings and gifts and counts via /api/tarot/history. Database and WAL are ignored by Git; default directory private on Unix, no encryption, no automated retention or backup; stop backend before copying the SQLite database and any remaining WAL/SHM files, protect local backups. Backend refuses non-loopback HOST; Socket.IO checks origin; Vite denies database files. Remote authentication, retention/deletion controls, long-running load and crash/power-loss validation and real LIVE testing remain outstanding.

P4.5 CI: [run 52978750832](https://github.com/thanhtran2005isme-art/GameLiveTikTok/actions/runs/52978750832) on `38e81bc` passed 150/150 tests, TypeScript, production build, Linux development startup and Windows launcher smoke. Tests reopen actual SQLite files and verify persistence, rollback, concurrent stale writer rejection, fairness, history API and paused AUTO recovery. Node 22 emits an experimental SQLite feature warning. Abrupt power-loss durability, long-duration load, browser UI, real TikTok LIVE and remote authentication remain unverified or outstanding.

## Windows operator environment (2026-12-31)

Windows is now the primary development and broadcast environment for the Tarot branch, with native TikTok LIVE Studio. Keep Linux compatibility and Linux CI; no game, queue, connector, voice or database engine rewrite is required. Use native Windows Node.js 22.13+ (22.x) or 24+ and a fresh npm install; do not copy Linux node_modules. Use run.bat or npm run dev; install the local VAIS1000 voice with npm run setup:luna-voice and Windows tar.exe. Use a separate Chrome/Edge window at /tarot-live, enable Lu Na voice, capture only that window in a portrait scene and verify application/system audio in LIVE Studio. SQLite is local and excluded from Git; stop the old backend and copy the database directory (including any remaining WAL/SHM) if retaining existing data. Never overwrite an existing database without a backup. Do not broadcast or connect a real account automatically. Windows desktop voice/WebGL/LIVE Studio and actual TikTok LIVE still need P4.6 validation.

## P4.6 — LIVE-only operator dashboard (2026-12-31)

P4.6 operator change: Tarot Dashboard now accepts live TikTok input only. Removed the simulated comment form and gift buttons; kept manual reading controls, AUTO, real event feed, queue fairness and SQLite. Runtime rejects old simulated Tarot socket requests with SIMULATION_DISABLED (even while disconnected). Internal integration tests can explicitly opt in via createGameServer({ enableTarotSimulationForTests: true }); that test-only option is not exposed through the runtime, UI or environment and is blocked while the TikTok connection is not DISCONNECTED. Existing database entries are deliberately preserved; use a separate test database if needed. Boss Battle simulation and branch main remain unchanged.

### Luna karaoke captions (P4.6)

Overlay and existing host voice preview highlight the currently spoken Vietnamese whitespace-delimited word/syllable in yellow, with earlier words gold. The caption uses decoded Web Audio playback time, existing sentence cues and approximate speech-activity/word-length boundaries. VAIS1000 does not expose exact word timestamps in the current API; this is estimated synchronization, not forced alignment. Caption clears at cancellation/end and does not control AUTO or reveal timing. Preview at /tarot-host-test via the sample voice button; no live comment simulation is reintroduced. Added pure timing/token tests; actual audio alignment and portrait capture still need operator validation.

### Smart Vietnamese comment parser (P4.6)

Natural Vietnamese requests no longer require colon or pipe syntax. Recognizes nine topics (LOVE, CAREER, MONEY, FAMILY, SELF, FUTURE, STUDY, FRIENDSHIP, GENERAL), including common abbreviations and name/date prefixes. Specific topics outrank broad time wording; first specific mention wins. Explicit legacy commands remain valid. Recognizable profile prefixes, dates and contact numbers are stripped from the queued question; dates are not used for readings. Raw incoming chat may remain in the operator-only transient event feed; name removal is heuristic and cannot guarantee anonymization of arbitrary text. Ordinary chat and room logistics are ignored; unsupported high-stakes prediction requests are rejected. Study and friendship have contextual spreads and card lenses; GENERAL uses broad future lenses with its own spread. Existing gift mapping, five-second cooldown, distinct valid ticket policy, and SQLite unchanged. Rules are local and heuristic, not an LLM or universal semantic recognition. Real-room validation pending.
