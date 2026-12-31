# Project status — Tarot LIVE

**Date:** 2026-12-30  
**Branch:** `tiktok-live-game-2`  
**Environment:** Windows, Node.js 22.13+ (22.x) or 24+, TikTok LIVE Studio  
**Phase:** P4.1–P4.5 local runtime implemented. P4.6 real-LIVE validation and remote production hardening pending.

## Accepted rules

- FREE: 3 cards, FIFO.
- PRIORITY: 1–9 coins by default; 3 cards.
- PREMIUM: 10+ coins by default; 5 cards and detailed interpretation; ahead of PRIORITY.
- Two paid readings, then one FREE if FREE is waiting.
- If a lane is empty, continue the other lane.
- No per-user reading limit; every valid request is a separate ticket.
- Gifts upgrade the oldest waiting request; if none waits, credit the next request.
- Gifts never mutate the active reading or bias card selection.
- TikTok LIVE connection is available from the Dashboard; the connector has not yet been validated against the owner's live room.

## Implemented

| Module | Status | Notes |
|---|---|---|
| QueueManager | Done | FREE FIFO, paid order, 2:1 fairness |
| Tarot deck | Done | 78 cards, 22 Major + 56 Minor, with 156 individual Vietnamese Rider–Waite–Smith interpretations |
| Card artwork | Done | 78 Rider–Waite–Smith Pamela-A faces in the dashboard, overlay and live 3D table |
| ReadingEngine | Done | 3/5 cards, orientation and topic interpretation |
| TarotSession | Done | Comment/gift intake, start, reveal, finish and snapshot |
| Socket.IO | Done | Tarot request, gift, admin and snapshot events |
| HTTP snapshot | Done | `GET /api/tarot/snapshot` |
| Tarot Dashboard | Done | Real TikTok feed, two queues and admin controls |
| 9:16 Live Overlay | Done | Full-height mobile scene with an enlarged host, separate card faces, synchronized captions and highlights |
| Host stage | P3 | Grab3D Mrs. Claus adapted as Luna with plum velvet, crescent brooch and seven clips |
| 3D card presentation | P3 | Card prop draws, travels and turns in WebGL; HTML card flips on the timed reveal cue |
| Articulated 3D host | P3 | Palm-supported deck, three tabletop riffles, persistent dealt cards, a hand-led flip on the felt and audio-driven mouth shapes |
| Vietnamese narration | P3 | Local VAIS1000 greeting and revealed readings, with Web Audio driving the mouth, pointing gesture and current card highlight |
| TikTok LIVE input | P4.1–P4.3 implemented | Connect/disconnect, chat, gifts, member joins, viewer count, avatars, reconnect and bounded event feed |
| Tests | Passed | 126/126 CI tests, including fake TikTok payloads and Socket.IO connection flow |

## P2 behavior

- Comment: nickname + topic + question creates a FREE ticket.
- Gift: 1–9 coins => PRIORITY / 3 cards; 10+ => PREMIUM / 5 cards.
- Repeat gifts accumulate on the oldest waiting ticket.
- If no waiting ticket exists, gift credit is held for the next comment.
- Next starts one server-authoritative reading.
- Reveal Next increments the revealed-card count by exactly one.
- Finish completes the active ticket and preserves the last reading for the overlay.
- Dashboard and overlay receive the same server snapshot.

## CI evidence

[Run 52700683366](https://github.com/thanhtran2005isme-art/GameLiveTikTok/actions/runs/52700683366) on commit `90d6852` passed:
- 96/96 unit and integration tests, 0 failures.
- Development startup smoke.
- TypeScript typecheck.
- Vite production build.
- Windows launcher smoke.

## CI evidence

[Run 52713823473](https://github.com/thanhtran2005isme-art/GameLiveTikTok/actions/runs/52713823473) on commit `68d0579` passed:
- 96/96 unit and integration tests, 0 failures.
- Development startup smoke.
- TypeScript typecheck.
- Vite production build.
- Windows launcher smoke.

## P4.1 CI evidence

[Run 52944405545](https://github.com/thanhtran2005isme-art/GameLiveTikTok/actions/runs/52944405545) on commit `a8ce7f5` passed:
- 126/126 unit and integration tests, 0 failures.
- Development startup smoke.
- TypeScript typecheck.
- Vite production build.
- Windows launcher smoke.

This validates the adapter with controlled fake payloads, not a real TikTok LIVE room.

## Not implemented

- Automatic voice activation after page navigation. The operator enables audio in the live overlay before starting a reading.
- Real LIVE validation with the owner's account; unit/integration tests use a fake connector.
- Raw activity feed remains in memory; accepted business events are durable.
- Authentication for remote administration; keep the backend bound to localhost during simulation.

## Next

Run a controlled P4.1 connection test while the owner's TikTok account is LIVE. Confirm user ID, avatar, comments, gift combo final packets and viewer count. Verify valid comments enter FREE, ordinary chat does not, verify real gift mapping, test P4.4 automatic reading in the browser, then address P4.5 persistence.


## P4.2

P4.2 accepts explicit Vietnamese commands (`bói tình yêu: câu hỏi`, `bói sự nghiệp: câu hỏi`, `bói tài chính: câu hỏi`, `bói gia đình: câu hỏi`, `bói bản thân: câu hỏi`, `bói tương lai: câu hỏi`) with or without accents, plus documented topic aliases such as `LOVE | câu hỏi`. Normal chat remains in the feed. Questions must contain a letter or digit, be nonempty and at most 500 characters. The adapter requires a stable platform user ID, message ID and room ID; nickname and username are not queue identities. Valid requests enter the existing server-authoritative queue as `tiktok:<platform ID>`. The adapter enforces a 5-second per-user interval between accepted live requests, not a lifetime or session quota; users may submit again after the interval. QueueManager deduplicates accepted event IDs across restarts when SQLite is enabled, including after adapter dedupe expiry/reconnect. P4.3 now applies validated real gifts to the queue. Real-room validation is pending.

P4.2 CI: [run 52973174376](https://github.com/thanhtran2005isme-art/GameLiveTikTok/actions/runs/52973174376) on `d4e36dc` passed 131/131 tests, TypeScript, production build, development startup smoke and Windows launcher smoke. Fake connector payloads only; real TikTok LIVE and browser UI validation remain pending.


## P4.3

P4.3 maps completed live gifts to the same `tiktok:<platform ID>` identity as live comments via the server-only `TarotSession.applyLiveGift()`. `TikTokGiftNormalizer.ts` validates gift type, ID, repeat count (1–100000), positive integer diamondCount and a safe integer product. The internal tier unit uses diamondCount × repeatCount as reported by the connector; it is not a payout or verified purchase price. Streakable gifts require repeatEnd and a nonzero group ID; non-streak gifts use their own message ID. Keys are scoped by room, sender and gift ID. Missing or invalid data is rejected visibly, never credited with a guessed amount. QueueManager deduplicates accepted gifts across restarts when SQLite is enabled even after reconnect and adapter cache expiry. Gifts apply to the oldest waiting ticket or become pending credit for a later explicit comment. 1–9 units = PRIORITY (3 cards), 10+ = PREMIUM (5 cards); FREE remains available, two paid then one FREE, no active-reading mutation or draw bias. Pending credit and accepted-event history persist in SQLite at runtime. No real room test has been performed.

P4.3 CI: [run 52974924530](https://github.com/thanhtran2005isme-art/GameLiveTikTok/actions/runs/52974924530) on `132e5d8` passed 137/137 tests, TypeScript, production build and development startup smoke. Windows launcher smoke passed. Real TikTok LIVE payloads and browser UI still require validation.

## P4.4 — Automatic Reading Runner (2026-12-31)

P4.4 adds a server-owned TarotAutoRunner. Default MANUAL; enable AUTO from Dashboard only when no manual reading is active. Open /tarot-live and enable Luna voice to claim a single overlay lease; AUTO waits for that ready overlay and a queued ticket. Phases PREPARE (personalized greeting/question and shuffle), DEAL (one authorized card at a time), PRESENT (all revealed reading sentences), CLOSE (closing animation) require completion acknowledgement from the owner socket with exact reading ID, step ID, phase and authorized count. Duplicate, stale, wrong-socket and invalid acknowledgements cannot advance. PAUSE lets the current step finish but does not issue another step until RESUME. On voice failure, overlay loss or timeout (120s prepare, 45s deal/close, 600s narration), AUTO pauses with the active ticket preserved; switch MANUAL to recover explicitly. Manual Next/Reveal/Finish are server-blocked in AUTO, including paused mode. No timed fallback silently marks a reading complete. Queue order, gifts, fairness and random card selection stay unchanged. Narration requires enabled browser audio and local VAIS1000; actual browser/WebGL/audio and real LIVE verification are pending. The lease is coordination, not authentication; localhost only.

P4.4 CI: [run 52976626948](https://github.com/thanhtran2005isme-art/GameLiveTikTok/actions/runs/52976626948) on `58dbb82` passed 144/144 tests, TypeScript, production build, development startup smoke and Windows launcher smoke. Runner and fake socket acknowledgements verified; real browser/WebGL animation, audio playback, OBS and TikTok LIVE are not verified. Animation completion uses the existing stage cue-duration timers plus actual narration promise completion; no server time-based advancement on missing acknowledgements.

## P4.5 — SQLite persistence (2026-12-31)

P4.5 local persistence: Node 22.13+ (22.x) or 24+ built-in node:sqlite. Runtime opens data/tarot.sqlite by default (TAROT_DB_PATH override); createGameServer without a path stays in-memory for isolated tests. Single backend writer, WAL, synchronous FULL, versioned checkpoint and optimistic revision check. Each accepted request/gift and start/reveal/finish commits the checkpoint and relevant journal/history in one transaction before returning success. Failed writes roll back the in-memory mutation and return STORAGE_ERROR; restart the backend after storage errors or writer conflicts. Preserves both queues, pending balances, ticket sequences, fairness counter, accepted event IDs, active cards/orientations and authorized reveal count, last completed reading, completed count, accepted-gift journal, completed readings and participant IDs/nicknames. Normal chat, avatars and full viewer roster are not stored. The checkpoint contains growing accepted IDs and is rewritten per mutation; this is a single-process MVP, not a high-throughput multi-instance database. AUTO/MANUAL preference persists, but AUTO always restores paused with no overlay lease. If a reading was active, switch MANUAL and finish the preserved spread; otherwise explicitly resume after enabling overlay voice. Does not persist audio playback time or claim exact-once narration. Dashboard loads the last 20 readings and gifts and counts via /api/tarot/history. Database and WAL are ignored by Git; default directory private on Unix, no encryption, no automated retention or backup; stop backend before copying the SQLite database and any remaining WAL/SHM files, protect local backups. Backend refuses non-loopback HOST; Socket.IO checks origin; Vite denies database files. Remote authentication, retention/deletion controls, long-running load and crash/power-loss validation and real LIVE testing remain outstanding.

P4.5 CI: [run 52978750832](https://github.com/thanhtran2005isme-art/GameLiveTikTok/actions/runs/52978750832) on `38e81bc` passed 150/150 tests, TypeScript, production build, Linux development startup and Windows launcher smoke. Tests reopen actual SQLite files and verify persistence, rollback, concurrent stale writer rejection, fairness, history API and paused AUTO recovery. Node 22 emits an experimental SQLite feature warning. Abrupt power-loss durability, long-duration load, browser UI, real TikTok LIVE and remote authentication remain unverified or outstanding.

## Windows operator environment (2026-12-31)

Windows is now the primary development and broadcast environment for the Tarot branch, with native TikTok LIVE Studio. Keep Linux compatibility and Linux CI; no game, queue, connector, voice or database engine rewrite is required. Use native Windows Node.js 22.13+ (22.x) or 24+ and a fresh npm install; do not copy Linux node_modules. Use run.bat or npm run dev; install the local VAIS1000 voice with npm run setup:luna-voice and Windows tar.exe. Use a separate Chrome/Edge window at /tarot-live, enable Lu Na voice, capture only that window in a portrait scene and verify application/system audio in LIVE Studio. SQLite is local and excluded from Git; stop the old backend and copy the database directory (including any remaining WAL/SHM) if retaining existing data. Never overwrite an existing database without a backup. Do not broadcast or connect a real account automatically. Windows desktop voice/WebGL/LIVE Studio and actual TikTok LIVE still need P4.6 validation.

### Windows VAIS1000 installer fix

Use Git for Windows tar and bzip2 when available. Pass archive basename and relative output directory to tar with the temporary directory as the native working directory, avoiding Windows drive-letter/backslash interpretation. Ignore inherited TAR_OPTIONS. SHA-256 verification and cleanup remain unchanged. Added an actual small tar.bz2 extraction test to Linux tests and Windows launcher smoke; full VAIS1000 installation on the operator machine remains to be verified.

### P4.6 realtime diagnostics

Dashboard separates chat/gift/all feeds (80 each), labels session counters, counts completed valid gift items and reported diamond units separately from event count, and shows freshness/source of viewer statistics and last event age. Initial room data cannot overwrite a pushed viewer count received during connect. Viewer count follows TikTok roomUser packets, not join counts; a 30s stale label is a diagnostic threshold, not a guarantee of delivery. Combo credit still occurs only on final packets. Screenshots from a public room establish connectivity but not exact count parity or latency. No change to queue, database or connector version.

### P4.6 viewer count fallback

When the latest viewer statistic is at least 20 seconds old, the adapter calls the pinned connector's documented fetchRoomInfo(roomId) method, at most once per interval with exponential failure backoff up to 120 seconds. It accepts only current-viewer fields (not cumulative visits), rejects a mismatched room, ignores late results after disconnect or a newer WebSocket statistic, and does not count HTTP refreshes as live chat events. Dashboard labels WebSocket vs room-statistics source and keeps the last known value with a warning when polling fails. No reconnect or gift logic changes. Actual provider freshness and agreement with TikTok web remain to be verified in a live room.

## P4.6 — LIVE-only operator dashboard (2026-12-31)

P4.6 operator change: Tarot Dashboard now accepts live TikTok input only. Removed the simulated comment form and gift buttons; kept manual reading controls, AUTO, real event feed, queue fairness and SQLite. Runtime rejects old simulated Tarot socket requests with SIMULATION_DISABLED (even while disconnected). Internal integration tests can explicitly opt in via createGameServer({ enableTarotSimulationForTests: true }); that test-only option is not exposed through the runtime, UI or environment and is blocked while the TikTok connection is not DISCONNECTED. Existing database entries are deliberately preserved; use a separate test database if needed. Boss Battle simulation and branch main remain unchanged.

### Luna karaoke captions (P4.6)

Overlay and existing host voice preview highlight the currently spoken Vietnamese whitespace-delimited word/syllable in yellow, with earlier words gold. The caption uses decoded Web Audio playback time, existing sentence cues and approximate speech-activity/word-length boundaries. VAIS1000 does not expose exact word timestamps in the current API; this is estimated synchronization, not forced alignment. Caption clears at cancellation/end and does not control AUTO or reveal timing. Preview at /tarot-host-test via the sample voice button; no live comment simulation is reintroduced. Added pure timing/token tests; actual audio alignment and portrait capture still need operator validation.

### Smart Vietnamese comment parser (P4.6)

Natural Vietnamese requests no longer require colon or pipe syntax. Recognizes nine topics (LOVE, CAREER, MONEY, FAMILY, SELF, FUTURE, STUDY, FRIENDSHIP, GENERAL), including common abbreviations and name/date prefixes. Specific topics outrank broad time wording; first specific mention wins. Explicit legacy commands remain valid. Recognizable profile prefixes, dates and contact numbers are stripped from the queued question; dates are not used for readings. Raw incoming chat may remain in the operator-only transient event feed; name removal is heuristic and cannot guarantee anonymization of arbitrary text. Ordinary chat and room logistics are ignored; unsupported high-stakes prediction requests are rejected. Study and friendship have contextual spreads and card lenses; GENERAL uses broad future lenses with its own spread. Existing gift mapping, five-second cooldown, distinct valid ticket policy, and SQLite unchanged. Rules are local and heuristic, not an LLM or universal semantic recognition. Real-room validation pending.

### Vietnamese relationship shorthand regression

Normalize common breakup, reconnection, and dating shorthand (chtay, ctay, ch tay, qlai, iu nhau) through a shared helper used by both parser and ReadingEngine. Relationship-only requests map to GENERAL unless a more specific topic is present; coworkers/friends must not be automatically mapped to LOVE. Add synthetic two-profile/date fixture, live adapter/gift integration and relationship-stability advice tests. Birth dates are not used to predict a relationship outcome. Existing queue policy unchanged. Real-room coverage remains incomplete.
