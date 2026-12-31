# Architecture — Tarot LIVE

## Target flow

```text
Simulation (tests only)     TikTok LIVE (manual connection)
            \                    /
             -> Normalized Live Event
                         |
                   Queue Manager
                         |
                TarotDeck + ReadingEngine
                         |
              Authoritative Tarot Session
                         |
                     Socket.IO
                   /           \
            Admin Dashboard   9:16 Live Overlay
                                  |
                          3D host + deck + cards
                                  |
                            TikTok LIVE Studio
                            (capture only)
```

## Implemented domain modules

- `shared/tarot-types.ts`: topics, tiers, request/gift inputs, card definitions and reading output.
- `server/src/tarot/QueueManager.ts`: FREE FIFO, paid ordering, 2:1 fairness, gift upgrades, pending credits and unlimited requests.
- `server/src/tarot/TarotDeck.ts`: 78-card catalogue, local image paths, secure no-repeat draw and orientation. `RiderWaiteSmith.ts` supplies one Vietnamese reading and keyword set per card ID and orientation.
- `server/src/tarot/ReadingEngine.ts`: tier validation, topic-specific 3/5-card spreads, per-card interpretation and synthesis.
- `server/src/tarot/TarotReadingTopics.ts`: maps each card and orientation to a focused observation and action for the selected topic. The engine uses the question to recognize relationship outlook, reconnecting with an ex or meeting someone new.
- `public/assets/tarot/cards/`: 78 Rider–Waite–Smith 1910 Pamela-A faces served as local WebP images.

## Deck and reading rules

- 22 Major Arcana + 56 Minor Arcana, 14 cards per suit.
- Each card has stable ID, VI/EN names, suit, upright/reversed keywords and meanings, and local historical artwork.
- Node.js `crypto.randomInt` + partial Fisher–Yates prevents repeats in a spread.
- Orientation is independent of card selection and gift tier.
- FREE/PRIORITY: 3 cards; PREMIUM: 5 cards.
- Topic positions and interpretation lenses: LOVE, CAREER, MONEY, FAMILY, SELF, FUTURE.
- Reading output contains image path, name, orientation, keywords, general meaning, topic interpretation, summary, advice and disclaimer.
- ReadingEngine validates tier, card count and interpretation depth.

## Runtime status

## P2 runtime modules

- `server/src/tarot/TarotSession.ts`: owns QueueManager + ReadingEngine and controls the active reading, revealed-card count and last completed reading.
- `server/src/createGameServer.ts`: publishes `tarot:snapshot`, accepts comment/gift/admin Socket.IO events and exposes `GET /api/tarot/snapshot`.
- `src/tarot/TarotDashboard.tsx`: real TikTok event feed, two queue lanes and Next/Reveal Next/Finish controls.
- `src/tarot/TarotLiveOverlay.tsx`: vertical 9:16 overlay. It renders only the first `revealedCardCount` cards from the authoritative reading snapshot. The overlay styles are in `src/tarot/tarot-live.css`. Both fonts are served locally with their license notices.

## Session contract

- Simulation comment input contains event ID, nickname, topic and question. The server derives a stable synthetic user ID from the nickname.
- Simulation gift input contains event ID, nickname, gift name, coin value and repeat count.
- QueueManager remains the source of truth for tier classification and queue fairness.
- ReadingEngine creates a reading only after the server selects the next ticket.
- `startNext()` creates one active reading; it does not start another while one is active.
- `revealNextCard()` advances exactly one card; the overlay never reveals future cards early.
- `finishActive()` completes the ticket and retains the last reading for the overlay.
- Gifts during an active reading apply to another waiting ticket or become pending credit; the active reading is not mutated.

The Tarot runtime supports manually initiated TikTok LIVE input; synthetic input is restricted to automated test fixtures. Runtime state persists in local SQLite.

- PREMIUM card interpretations include extra per-position context and a more detailed reflective next-step prompt; FREE/PRIORITY use concise standard interpretations.


## Historical P3 host/dealing prototype

- `src/tarot/TarotHostStage.tsx` loads the available Hero_69 Spine 2D skeleton as a temporary character fallback.
- Current animation mapping is `idling` (idle), `standby` (start/shuffle placeholder) and `swipe` (deal placeholder). The source model has no purpose-built Tarot shuffle or card-deal clips.
- The deck prop, table and card objects use CSS perspective/3D transforms. A server reveal increment starts a deal motion; after the deal transition the corresponding card flips face-up.
- The server remains authoritative. `TarotSession.revealNextCard()` controls which card may be revealed; the client only animates that state.
- **Actual 3D host is not included yet.** No GLB/GLTF/FBX/VRM model exists in the current repository. See `public/assets/tarot/host/README.md` for the required asset contract.

## Current P3 host — Madame Luna

- The overlay and `/tarot-host-test` load the locally adapted Grab3D Mrs. Claus GLB. The preview plays and exports seven Tarot clips retargeted to the body skeleton. The original procedural host is the model-loading fallback.
- The active sequence greets, shuffles and deals each card authorized by the server. The HTML card flips during the prop turn and remains usable through the WebGL fallback.
- The adapted host uses weighted finger joints and a felt-supported turn. Local VAIS1000 narration plays after an operator enables audio, with lip movement driven by the playback clock. The voice route reads a spread after the server authorizes all its cards. TikTok LIVE Studio capture remains open.
- The shared narration script assigns a card index to each spoken sentence about a card. The overlay uses the index of the audio segment that starts playing to position the hand and highlight that card. The summary and advice carry no card index.
- Narration parts also carry their section. The capture panel displays the current sentence above the stage, and the matching card receives an outline on the table and in the on-screen spread. The full transcript stays below the 9:16 capture area.
- The spoken script presents the oriented meaning before the question interpretation for each card. The overlay and the 3D table resolve the same artwork from the server-authorized cards.

## P4.1 TikTok LIVE telemetry

- `server/src/adapters/TikTokLiveConnectorProvider.ts` dynamically imports the exact `tiktok-live-connector@2.4.0` runtime package. `processInitialData: false` prevents replay of the initial backlog.
- `server/src/adapters/TarotTikTokAdapter.ts` owns connect/disconnect, bounded reconnect, event normalization, event deduplication, recent viewer state and a bounded activity feed.
- `server/src/createGameServer.ts` creates the Tarot adapter, exposes `tarot:tiktok:connect` and `tarot:tiktok:disconnect`, and broadcasts `tarot:tiktok:snapshot`.
- `src/tarot/TarotDashboard.tsx` provides the username/URL input, connection state, viewer count, event counters and avatar-backed recent activity.
- P4.2 calls the server-only `TarotSession.addLiveComment()` for validated real chat. P4.3 handles validated real gifts.
- Platform IDs are normalized to strings. Avatar URLs are accepted only for HTTP(S). Missing profile fields are allowed.
- The connector's room-user statistic updates viewer count; member events indicate joins, not a complete viewer roster.


## P4.2 — Comment registration

P4.2 accepts explicit Vietnamese commands (`bói tình yêu: câu hỏi`, `bói sự nghiệp: câu hỏi`, `bói tài chính: câu hỏi`, `bói gia đình: câu hỏi`, `bói bản thân: câu hỏi`, `bói tương lai: câu hỏi`) with or without accents, plus documented topic aliases such as `LOVE | câu hỏi`. Normal chat remains in the feed. Questions must contain a letter or digit, be nonempty and at most 500 characters. The adapter requires a stable platform user ID, message ID and room ID; nickname and username are not queue identities. Valid requests enter the existing server-authoritative queue as `tiktok:<platform ID>`. The adapter enforces a 5-second per-user interval between accepted live requests, not a lifetime or session quota; users may submit again after the interval. QueueManager deduplicates accepted event IDs across restarts when SQLite is enabled, including after adapter dedupe expiry/reconnect. P4.3 now applies validated real gifts to the queue. Real-room validation is pending.

`TikTok CHAT → TarotCommentParser → adapter validation/cooldown → TarotSession.addLiveComment → QueueManager → tarot:snapshot`. The simulation socket keeps its existing synthetic identity path; the client cannot submit an arbitrary TikTok identity through it.

## P4.3 — Live gift mapping (2026-12-31)

P4.3 maps completed live gifts to the same `tiktok:<platform ID>` identity as live comments via the server-only `TarotSession.applyLiveGift()`. `TikTokGiftNormalizer.ts` validates gift type, ID, repeat count (1–100000), positive integer diamondCount and a safe integer product. The internal tier unit uses diamondCount × repeatCount as reported by the connector; it is not a payout or verified purchase price. Streakable gifts require repeatEnd and a nonzero group ID; non-streak gifts use their own message ID. Keys are scoped by room, sender and gift ID. Missing or invalid data is rejected visibly, never credited with a guessed amount. QueueManager deduplicates accepted gifts across restarts when SQLite is enabled even after reconnect and adapter cache expiry. Gifts apply to the oldest waiting ticket or become pending credit for a later explicit comment. 1–9 units = PRIORITY (3 cards), 10+ = PREMIUM (5 cards); FREE remains available, two paid then one FREE, no active-reading mutation or draw bias. Pending credit and accepted-event history persist in SQLite at runtime. No real room test has been performed.

## P4.4 — Automatic Reading Runner (2026-12-31)

P4.4 adds a server-owned TarotAutoRunner. Default MANUAL; enable AUTO from Dashboard only when no manual reading is active. Open /tarot-live and enable Luna voice to claim a single overlay lease; AUTO waits for that ready overlay and a queued ticket. Phases PREPARE (personalized greeting/question and shuffle), DEAL (one authorized card at a time), PRESENT (all revealed reading sentences), CLOSE (closing animation) require completion acknowledgement from the owner socket with exact reading ID, step ID, phase and authorized count. Duplicate, stale, wrong-socket and invalid acknowledgements cannot advance. PAUSE lets the current step finish but does not issue another step until RESUME. On voice failure, overlay loss or timeout (120s prepare, 45s deal/close, 600s narration), AUTO pauses with the active ticket preserved; switch MANUAL to recover explicitly. Manual Next/Reveal/Finish are server-blocked in AUTO, including paused mode. No timed fallback silently marks a reading complete. Queue order, gifts, fairness and random card selection stay unchanged. Narration requires enabled browser audio and local VAIS1000; actual browser/WebGL/audio and real LIVE verification are pending. The lease is coordination, not authentication; localhost only.

## P4.5 — SQLite persistence (2026-12-31)

P4.5 local persistence: Node 22.13+ (22.x) or 24+ built-in node:sqlite. Runtime opens data/tarot.sqlite by default (TAROT_DB_PATH override); createGameServer without a path stays in-memory for isolated tests. Single backend writer, WAL, synchronous FULL, versioned checkpoint and optimistic revision check. Each accepted request/gift and start/reveal/finish commits the checkpoint and relevant journal/history in one transaction before returning success. Failed writes roll back the in-memory mutation and return STORAGE_ERROR; restart the backend after storage errors or writer conflicts. Preserves both queues, pending balances, ticket sequences, fairness counter, accepted event IDs, active cards/orientations and authorized reveal count, last completed reading, completed count, accepted-gift journal, completed readings and participant IDs/nicknames. Normal chat, avatars and full viewer roster are not stored. The checkpoint contains growing accepted IDs and is rewritten per mutation; this is a single-process MVP, not a high-throughput multi-instance database. AUTO/MANUAL preference persists, but AUTO always restores paused with no overlay lease. If a reading was active, switch MANUAL and finish the preserved spread; otherwise explicitly resume after enabling overlay voice. Does not persist audio playback time or claim exact-once narration. Dashboard loads the last 20 readings and gifts and counts via /api/tarot/history. Database and WAL are ignored by Git; default directory private on Unix, no encryption, no automated retention or backup; stop backend before copying the SQLite database and any remaining WAL/SHM files, protect local backups. Backend refuses non-loopback HOST; Socket.IO checks origin; Vite denies database files. Remote authentication, retention/deletion controls, long-running load and crash/power-loss validation and real LIVE testing remain outstanding.

## Windows operator environment (2026-12-31)

Windows is now the primary development and broadcast environment for the Tarot branch, with native TikTok LIVE Studio. Keep Linux compatibility and Linux CI; no game, queue, connector, voice or database engine rewrite is required. Use native Windows Node.js 22.13+ (22.x) or 24+ and a fresh npm install; do not copy Linux node_modules. Use run.bat or npm run dev; install the local VAIS1000 voice with npm run setup:luna-voice and Windows tar.exe. Use a separate Chrome/Edge window at /tarot-live, enable Lu Na voice, capture only that window in a portrait scene and verify application/system audio in LIVE Studio. SQLite is local and excluded from Git; stop the old backend and copy the database directory (including any remaining WAL/SHM) if retaining existing data. Never overwrite an existing database without a backup. Do not broadcast or connect a real account automatically. Windows desktop voice/WebGL/LIVE Studio and actual TikTok LIVE still need P4.6 validation.

## P4.6 — LIVE-only operator dashboard (2026-12-31)

P4.6 operator change: Tarot Dashboard now accepts live TikTok input only. Removed the simulated comment form and gift buttons; kept manual reading controls, AUTO, real event feed, queue fairness and SQLite. Runtime rejects old simulated Tarot socket requests with SIMULATION_DISABLED (even while disconnected). Internal integration tests can explicitly opt in via createGameServer({ enableTarotSimulationForTests: true }); that test-only option is not exposed through the runtime, UI or environment and is blocked while the TikTok connection is not DISCONNECTED. Existing database entries are deliberately preserved; use a separate test database if needed. Boss Battle simulation and branch main remain unchanged.

### Luna karaoke captions (P4.6)

Overlay and existing host voice preview highlight the currently spoken Vietnamese whitespace-delimited word/syllable in yellow, with earlier words gold. The caption uses decoded Web Audio playback time, existing sentence cues and approximate speech-activity/word-length boundaries. VAIS1000 does not expose exact word timestamps in the current API; this is estimated synchronization, not forced alignment. Caption clears at cancellation/end and does not control AUTO or reveal timing. Preview at /tarot-host-test via the sample voice button; no live comment simulation is reintroduced. Added pure timing/token tests; actual audio alignment and portrait capture still need operator validation.

### Smart Vietnamese comment parser (P4.6)

Natural Vietnamese requests no longer require colon or pipe syntax. Recognizes nine topics (LOVE, CAREER, MONEY, FAMILY, SELF, FUTURE, STUDY, FRIENDSHIP, GENERAL), including common abbreviations and name/date prefixes. Specific topics outrank broad time wording; first specific mention wins. Explicit legacy commands remain valid. Recognizable profile prefixes, dates and contact numbers are stripped from the queued question; dates are not used for readings. Raw incoming chat may remain in the operator-only transient event feed; name removal is heuristic and cannot guarantee anonymization of arbitrary text. Ordinary chat and room logistics are ignored; unsupported high-stakes prediction requests are rejected. Study and friendship have contextual spreads and card lenses; GENERAL uses broad future lenses with its own spread. Existing gift mapping, five-second cooldown, distinct valid ticket policy, and SQLite unchanged. Rules are local and heuristic, not an LLM or universal semantic recognition. Real-room validation pending.
