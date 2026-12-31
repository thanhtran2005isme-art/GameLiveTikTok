# Tarot LIVE

TikTok LIVE Tarot experience. Viewers register through real TikTok comments, gifts improve queue priority and reading depth, and the live overlay reveals cards one by one.

**Repository:** https://github.com/thanhtran2005isme-art/GameLiveTikTok  
**Active branch:** `tiktok-live-game-2`  
**Development & broadcasting:** Windows · Node.js 22.13+ (22.x) or 24+ · TikTok LIVE Studio  
**Current phase:** P4.5 local SQLite persistence implemented; browser AUTO and real-LIVE validation pending.

## Run on Windows

Install Git for Windows and native Windows Node.js 24 LTS (or supported Node 22). Open PowerShell in the folder where you want the project:

```powershell
git clone -b tiktok-live-game-2 --single-branch https://github.com/thanhtran2005isme-art/GameLiveTikTok.git
cd GameLiveTikTok
npm.cmd install
npm.cmd run setup:luna-voice
.\run.bat
```

If already cloned on Windows, open the repository, check the branch and run `git pull --ff-only origin tiktok-live-game-2` followed by `npm.cmd install`. Double-click `run.bat` for subsequent launches. The alternative is `npm.cmd run dev`. PowerShell uses `npm.cmd` to avoid execution-policy issues with npm.ps1.

See [Windows setup and P4.6 LIVE Studio checklist](docs/WINDOWS_LIVE_SETUP.md). Linux remains supported for development; Windows is the broadcast target.

- Run `npm run setup:luna-voice` once to install the local Vietnamese voice. The setup downloads about 64 MB and requires `tar`.
- Tarot Dashboard: http://127.0.0.1:5173/
- 9:16 live overlay: http://127.0.0.1:5173/tarot-live
- Madame Luna preview, close-up camera and GLB export: http://127.0.0.1:5173/tarot-host-test
- Legacy Boss Battle dashboard: http://127.0.0.1:5173/boss
- Legacy game display: http://127.0.0.1:5173/game

Capture the `/tarot-live` window in TikTok LIVE Studio. It is designed for a vertical 9:16 canvas.

The capture area fills the portrait viewport. It places the current spoken sentence above Luna and uses separate, full-face cards below her table. It reserves space at the top, right and bottom for viewer interface overlays. Use a 9:16 viewport for capture, and scroll below it for the full explanations. The overlay serves Cormorant Garamond and Be Vietnam Pro locally, with Vietnamese subsets included.

## Product rules

| Tier | Entry | Cards | Interpretation | Queue |
|---|---|---:|---|---|
| FREE | Valid comment, no gift | 3 | Standard | FIFO free queue |
| PRIORITY | Gift 1–9 coins by default | 3 | Standard | Paid queue |
| PREMIUM | Gift >=10 coins by default | 5 | Detailed | Highest paid tier |

- PREMIUM before PRIORITY; FIFO within each tier.
- At most two paid readings while FREE is waiting, then one FREE.
- If one lane is empty, continue the other lane.
- Unlimited requests per viewer; each valid request is a separate ticket.
- Gifts upgrade the oldest waiting ticket. If none waits, gift credit is held for the next request.
- Gifts never mutate an active reading or bias card selection.

## Live operation

Connect a public TikTok LIVE room manually in the Dashboard. Valid comments register requests and gifts upgrade waiting tickets. Open the portrait overlay, enable Lu Na voice, and use AUTO or the manual reading controls. The old comment/gift simulator UI has been removed; fake inputs remain available only in internal automated test fixtures.

## Tarot deck and engine

- 78 cards: 22 Major Arcana + 56 Minor Arcana.
- Vietnamese/English names and 156 individually written Vietnamese readings and keyword sets. They follow the Rider–Waite–Smith tradition using [A. E. Waite's *The Pictorial Key to the Tarot*, Part III](https://en.wikisource.org/wiki/The_Pictorial_Key_to_the_Tarot/Part_3).
- 78 locally bundled card faces from the 1910 Rider–Waite–Smith Pamela-A edition. The original scans and their credits are listed in [card artwork sources](public/assets/tarot/cards/README.md).
- Secure no-repeat draw using Node.js crypto `randomInt` and partial Fisher–Yates.
- FREE/PRIORITY: 3 cards; PREMIUM: 5 cards.
- LOVE, CAREER, MONEY, FAMILY, SELF and FUTURE readings use card-specific cues for the selected topic. An upcoming-love question uses relationship positions, an outlook and a practical next step.
- Deterministic interpretation; no external AI/API dependency.

## Main modules

- `server/src/tarot/QueueManager.ts` — queue priority and fairness.
- `server/src/tarot/TarotDeck.ts` — card catalogue and secure draw.
- `server/src/tarot/ReadingEngine.ts` — spread and interpretation generation.
- `server/src/tarot/TarotSession.ts` — server-authoritative reading lifecycle.
- `server/src/createGameServer.ts` — Socket.IO and HTTP integration.
- `src/tarot/TarotDashboard.tsx` — live operator/admin screen.
- `src/tarot/TarotLiveOverlay.tsx` — 9:16 live overlay.

## Verify

```bash
npm test
npm run typecheck
npm run build
```

Keep Tarot work on `tiktok-live-game-2`; keep `main` unchanged. TikTok LIVE connects only when manually started from the Tarot Dashboard.

CI validation: [run 52700683366](https://github.com/thanhtran2005isme-art/GameLiveTikTok/actions/runs/52700683366) passed **96/96 tests**, startup smoke, TypeScript typecheck, production build and Windows launcher smoke.


## P3 host and dealing

- Madame Luna uses the rigged [Mrs. Claus model by Grab3D](https://grab3d.com/models/characters/mrs-claus/) under CC0, with 30 additional finger bones and seven facial shapes for speech, blinking and expression. [Asset credits and rebuild instructions](public/assets/tarot/host/README.md).
- The host reaches around the costume with fixed-length arm segments. It puts the card face down, then lifts the free edge with a fingertip while the opposite edge rests on the felt. The preview plays and exports seven clips with the selected deal slot.
- The held deck follows the shaped palm. The shuffle puts the deck on the felt and interleaves two packets three times before picking it up. Dealt cards stay in the 3D spread until the next reading starts.
- **Thử lời chào** and **Đọc thử trải bài** play Lu Na's local Vietnamese voice. In **LIVE**, click **Bật giọng Lu Na** once per page so the browser can play sound. Lu Na points at each card as she reads it, and the corresponding card lights up below the scene. The highlight clears when the summary begins.
- The overlay greets and shuffles at the start of a reading. It begins one deal for each server-authorized reveal and flips the HTML card during the prop turn. PREMIUM lays out five cards in one row for 9:16 capture.
- Lu Na reads the oriented card meaning followed by its interpretation for the viewer's question. Both are displayed while she reads and remain available under **Xem lời giải từng lá**.
- The voice runs locally with Sherpa-ONNX and VAIS1000. It uses the revealed interpretation and skips viewer names and questions in voice synthesis. TikTok LIVE Studio capture remains open.


## P4.1 — TikTok LIVE connection

The Dashboard now connects to a public LIVE room using the pinned `tiktok-live-connector@2.4.0` package (MIT; Node.js >=20). Enter an `@username` or LIVE URL in the TikTok LIVE Connection panel.

- Receives chat, gift, member-join, room viewer-count, like, follow and share events.
- Preserves platform user IDs as strings and displays nickname, username and avatar when supplied by the event.
- Uses `processInitialData: false` to avoid replaying the room's initial backlog into the activity feed.
- Handles gift streaks only on the final `repeatEnd` packet and deduplicates by message/group ID.
- Maintains a bounded in-memory event feed and recent-viewer list; no user profile history is persisted.
- Reconnects with bounded exponential backoff and stops on stream end or manual disconnect.
- Real comment registration and validated gift upgrades are active; simulation input is test-only.

The connector is unofficial and relies on TikTok's reverse-engineered Webcast protocol. It is not a TikTok official API. Real-LIVE connectivity depends on TikTok and the connector's signing route and may change without notice.

After pulling this commit, run `npm install` once to resolve the newly pinned connector and refresh the local lockfile, then `npm run dev`. Do not use `npm ci` until the refreshed lockfile has been committed.

P4.1 CI: [run 52944405545](https://github.com/thanhtran2005isme-art/GameLiveTikTok/actions/runs/52944405545) passed **126/126 tests**, TypeScript, production build, startup smoke and Windows launcher smoke. Real TikTok room validation is still pending.


## P4.2 — Comment registration

P4.2 accepts explicit Vietnamese commands (`bói tình yêu: câu hỏi`, `bói sự nghiệp: câu hỏi`, `bói tài chính: câu hỏi`, `bói gia đình: câu hỏi`, `bói bản thân: câu hỏi`, `bói tương lai: câu hỏi`) with or without accents, plus documented topic aliases such as `LOVE | câu hỏi`. Normal chat remains in the feed. Questions must contain a letter or digit, be nonempty and at most 500 characters. The adapter requires a stable platform user ID, message ID and room ID; nickname and username are not queue identities. Valid requests enter the existing server-authoritative queue as `tiktok:<platform ID>`. The adapter enforces a 5-second per-user interval between accepted live requests, not a lifetime or session quota; users may submit again after the interval. QueueManager deduplicates accepted event IDs across restarts when SQLite is enabled, including after adapter dedupe expiry/reconnect. P4.3 now applies validated real gifts to the queue. Real-room validation is pending.

P4.2 CI: [run 52973174376](https://github.com/thanhtran2005isme-art/GameLiveTikTok/actions/runs/52973174376) on `d4e36dc` passed 131/131 tests, TypeScript, production build, development startup smoke and Windows launcher smoke. Fake connector payloads only; real TikTok LIVE and browser UI validation remain pending.


## P4.3 — Live gift mapping

P4.3 maps completed live gifts to the same `tiktok:<platform ID>` identity as live comments via the server-only `TarotSession.applyLiveGift()`. `TikTokGiftNormalizer.ts` validates gift type, ID, repeat count (1–100000), positive integer diamondCount and a safe integer product. The internal tier unit uses diamondCount × repeatCount as reported by the connector; it is not a payout or verified purchase price. Streakable gifts require repeatEnd and a nonzero group ID; non-streak gifts use their own message ID. Keys are scoped by room, sender and gift ID. Missing or invalid data is rejected visibly, never credited with a guessed amount. QueueManager deduplicates accepted gifts across restarts when SQLite is enabled even after reconnect and adapter cache expiry. Gifts apply to the oldest waiting ticket or become pending credit for a later explicit comment. 1–9 units = PRIORITY (3 cards), 10+ = PREMIUM (5 cards); FREE remains available, two paid then one FREE, no active-reading mutation or draw bias. Pending credit and accepted-event history persist in SQLite at runtime. No real room test has been performed.

P4.3 CI: [run 52974924530](https://github.com/thanhtran2005isme-art/GameLiveTikTok/actions/runs/52974924530) on `132e5d8` passed 137/137 tests, TypeScript, production build and development startup smoke. Windows launcher smoke passed. Real TikTok LIVE payloads and browser UI still require validation.

## P4.4 — Automatic Reading Runner (2026-12-31)

P4.4 adds a server-owned TarotAutoRunner. Default MANUAL; enable AUTO from Dashboard only when no manual reading is active. Open /tarot-live and enable Luna voice to claim a single overlay lease; AUTO waits for that ready overlay and a queued ticket. Phases PREPARE (personalized greeting/question and shuffle), DEAL (one authorized card at a time), PRESENT (all revealed reading sentences), CLOSE (closing animation) require completion acknowledgement from the owner socket with exact reading ID, step ID, phase and authorized count. Duplicate, stale, wrong-socket and invalid acknowledgements cannot advance. PAUSE lets the current step finish but does not issue another step until RESUME. On voice failure, overlay loss or timeout (120s prepare, 45s deal/close, 600s narration), AUTO pauses with the active ticket preserved; switch MANUAL to recover explicitly. Manual Next/Reveal/Finish are server-blocked in AUTO, including paused mode. No timed fallback silently marks a reading complete. Queue order, gifts, fairness and random card selection stay unchanged. Narration requires enabled browser audio and local VAIS1000; actual browser/WebGL/audio and real LIVE verification are pending. The lease is coordination, not authentication; localhost only.

P4.4 CI: [run 52976626948](https://github.com/thanhtran2005isme-art/GameLiveTikTok/actions/runs/52976626948) on `58dbb82` passed 144/144 tests, TypeScript, production build, development startup smoke and Windows launcher smoke. Runner and fake socket acknowledgements verified; real browser/WebGL animation, audio playback, OBS and TikTok LIVE are not verified. Animation completion uses the existing stage cue-duration timers plus actual narration promise completion; no server time-based advancement on missing acknowledgements.

## P4.5 — SQLite persistence (2026-12-31)

P4.5 local persistence: Node 22.13+ (22.x) or 24+ built-in node:sqlite. Runtime opens data/tarot.sqlite by default (TAROT_DB_PATH override); createGameServer without a path stays in-memory for isolated tests. Single backend writer, WAL, synchronous FULL, versioned checkpoint and optimistic revision check. Each accepted request/gift and start/reveal/finish commits the checkpoint and relevant journal/history in one transaction before returning success. Failed writes roll back the in-memory mutation and return STORAGE_ERROR; restart the backend after storage errors or writer conflicts. Preserves both queues, pending balances, ticket sequences, fairness counter, accepted event IDs, active cards/orientations and authorized reveal count, last completed reading, completed count, accepted-gift journal, completed readings and participant IDs/nicknames. Normal chat, avatars and full viewer roster are not stored. The checkpoint contains growing accepted IDs and is rewritten per mutation; this is a single-process MVP, not a high-throughput multi-instance database. AUTO/MANUAL preference persists, but AUTO always restores paused with no overlay lease. If a reading was active, switch MANUAL and finish the preserved spread; otherwise explicitly resume after enabling overlay voice. Does not persist audio playback time or claim exact-once narration. Dashboard loads the last 20 readings and gifts and counts via /api/tarot/history. Database and WAL are ignored by Git; default directory private on Unix, no encryption, no automated retention or backup; stop backend before copying the SQLite database and any remaining WAL/SHM files, protect local backups. Backend refuses non-loopback HOST; Socket.IO checks origin; Vite denies database files. Remote authentication, retention/deletion controls, long-running load and crash/power-loss validation and real LIVE testing remain outstanding.

Run `npm install` and `npm run dev` as usual. For a clean isolated simulation use a separate `TAROT_DB_PATH` outside public assets; never delete the production database to reset a test.

P4.5 CI: [run 52978750832](https://github.com/thanhtran2005isme-art/GameLiveTikTok/actions/runs/52978750832) on `38e81bc` passed 150/150 tests, TypeScript, production build, Linux development startup and Windows launcher smoke. Tests reopen actual SQLite files and verify persistence, rollback, concurrent stale writer rejection, fairness, history API and paused AUTO recovery. Node 22 emits an experimental SQLite feature warning. Abrupt power-loss durability, long-duration load, browser UI, real TikTok LIVE and remote authentication remain unverified or outstanding.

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
