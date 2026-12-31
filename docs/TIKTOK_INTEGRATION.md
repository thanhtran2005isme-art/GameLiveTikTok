# TikTok LIVE Integration — P4.3 implemented

**Current scope:** P4.1 connects to a TikTok LIVE room and displays user, avatar, chat, gift, member-join and viewer-count telemetry in the Tarot Dashboard. P4.2 parses explicit comments into Tarot tickets. P4.3 applies validated gifts to QueueManager.

## Provider and license

- Package: `tiktok-live-connector@2.4.0`.
- Upstream: https://github.com/zerodytrash/TikTok-Live-Connector/tree/v2.4.0
- License: MIT (see the upstream tag's LICENSE).
- Node engine in upstream package: >=20.0.0; compatible with the project's Node 22 runtime.
- Pin exactly to `2.4.0`. Do not use a caret range or automatically upgrade. Later package versions changed licensing to AGPL-3.0-only.
- This is an unofficial client for TikTok's reverse-engineered Webcast protocol, not a TikTok official API. Events and connection behavior can change.
- The connector uses a signing route/provider to obtain a signed WebSocket URL. Provider availability, limits and terms are separate from TikTok; verify them before public/commercial deployment.

## Connect

1. Start the backend and Vite app with `npm run dev`.
2. Open the Dashboard at `http://127.0.0.1:5173/`.
3. In **Kết nối TikTok LIVE**, enter `@username` or a public LIVE URL.
4. Click **KẾT NỐI**. The account must be LIVE and publicly readable by the connector.
5. The Dashboard shows connection state, room ID, viewer count, comment count, gift count, member joins and a recent activity feed with avatars when TikTok supplies them.
6. Click **NGẮT KẾT NỐI** to stop. The server also stops the connection on shutdown.

No TikTok password, browser cookie, session ID or OAuth credential is requested or stored. The username is entered in the Dashboard and held in server memory for the active connection.

## Event mapping

| Connector event | P4.1 data | Current behavior |
|---|---|---|
| `chat` | user ID, uniqueId, nickname, avatar, comment, msgId | Add to feed; queue explicit valid requests |
| `gift` | user, gift ID/name, diamondCount, repeatCount, repeatEnd, groupId | Add completed gift to feed and apply validated credit to queue |
| `member` | joining user, nickname/avatar, memberCount | Add join activity |
| `roomUser` | viewerCount | Update viewer-count metric |
| `like` | user and like count | Update telemetry |
| `follow` | user | Add follow activity |
| `share` | user | Add share activity |

User IDs remain strings to avoid precision loss. Avatar extraction supports `profilePictureUrl`, `profilePicture` URL lists and avatar size variants. TikTok may omit avatars on some event types; the Dashboard then displays an initial.

The connector's `roomUser` event supplies a viewer-count statistic. `member` is a join notification, not a complete roster of everyone watching. The app does not claim to enumerate every viewer.

## Replay and gift-streak handling

- Provider option `processInitialData: false` prevents the initial connection batch from replaying old comments and gifts into the P4.1 feed.
- For streakable gifts (`giftType === 1`), intermediate packets are ignored. Only the final `repeatEnd` packet is recorded.
- Gift value is calculated only when `diamondCount` exists: `diamondCount * repeatCount`. Missing values remain unknown; the adapter never invents a coin value.
- Event IDs use room + message ID or gift group ID. A bounded in-memory dedupe window handles repeated deliveries.
- Reconnect uses bounded exponential backoff. A stream-end event stops retrying; the operator can connect again when a new LIVE starts.

## Runtime architecture

```
TikTok LIVE Webcast
  -> TikTokLiveConnectorProvider (pinned 2.4.0)
  -> TarotTikTokAdapter
  -> tarot:tiktok:snapshot (Socket.IO)
  -> Tarot Dashboard event feed
```

The existing `TarotSession`, `QueueManager` and `ReadingEngine` are unchanged. Synthetic input is restricted to internal automated tests.

## Important P4.2/P4.3 boundary

P4.2 accepts explicit Vietnamese commands (`bói tình yêu: câu hỏi`, `bói sự nghiệp: câu hỏi`, `bói tài chính: câu hỏi`, `bói gia đình: câu hỏi`, `bói bản thân: câu hỏi`, `bói tương lai: câu hỏi`) with or without accents, plus documented topic aliases such as `LOVE | câu hỏi`. Normal chat remains in the feed. Questions must contain a letter or digit, be nonempty and at most 500 characters. The adapter requires a stable platform user ID, message ID and room ID; nickname and username are not queue identities. Valid requests enter the existing server-authoritative queue as `tiktok:<platform ID>`. The adapter enforces a 5-second per-user interval between accepted live requests, not a lifetime or session quota; users may submit again after the interval. QueueManager deduplicates accepted event IDs across restarts when SQLite is enabled, including after adapter dedupe expiry/reconnect. P4.3 now applies validated real gifts to the queue. Real-room validation is pending.

P4.3 maps completed live gifts to the same `tiktok:<platform ID>` identity as live comments via the server-only `TarotSession.applyLiveGift()`. `TikTokGiftNormalizer.ts` validates gift type, ID, repeat count (1–100000), positive integer diamondCount and a safe integer product. The internal tier unit uses diamondCount × repeatCount as reported by the connector; it is not a payout or verified purchase price. Streakable gifts require repeatEnd and a nonzero group ID; non-streak gifts use their own message ID. Keys are scoped by room, sender and gift ID. Missing or invalid data is rejected visibly, never credited with a guessed amount. QueueManager deduplicates accepted gifts across restarts when SQLite is enabled even after reconnect and adapter cache expiry. Gifts apply to the oldest waiting ticket or become pending credit for a later explicit comment. 1–9 units = PRIORITY (3 cards), 10+ = PREMIUM (5 cards); FREE remains available, two paid then one FREE, no active-reading mutation or draw bias. Pending credit and accepted-event history persist in SQLite at runtime. No real room test has been performed.

## Install and verify on Zorin OS

After pulling the P4.1 commit, run `npm install` once to resolve the exact dependency and refresh the local package lock. The repository's lockfile must be committed after this refresh; until then, do not use `npm ci`.

```bash
cd ~/GameLiveTikTok
npm install
npm test
npm run typecheck
npm run build
npm run dev
```

Fake-connection tests validate payload normalization, deduplication, gift streak handling, reconnect guards and Socket.IO broadcasting. They do not prove that TikTok will accept a real connection. Perform a controlled test only while the owner is actively LIVE.

## Security and operations

- Keep the backend bound to `127.0.0.1`; do not expose unauthenticated connect/disconnect controls to the public internet.
- Do not add cookies, session IDs or passwords to `.env`, source code, logs or Git.
- Event feeds and recent viewers are in memory and bounded; no TikTok profile data is persisted.
- The connector is unofficial and can break when TikTok changes Webcast or signing behavior.
- Do not treat viewer count as a unique-user roster or as a guaranteed exact real-time count.

## P4.1 CI evidence

[Run 52944405545](https://github.com/thanhtran2005isme-art/GameLiveTikTok/actions/runs/52944405545) passed 126/126 tests, typecheck, production build, startup smoke and Windows launcher smoke. The connection tests use fake event payloads; a controlled real LIVE room test is still required.


## P4.3 gift intake

P4.3 maps completed live gifts to the same `tiktok:<platform ID>` identity as live comments via the server-only `TarotSession.applyLiveGift()`. `TikTokGiftNormalizer.ts` validates gift type, ID, repeat count (1–100000), positive integer diamondCount and a safe integer product. The internal tier unit uses diamondCount × repeatCount as reported by the connector; it is not a payout or verified purchase price. Streakable gifts require repeatEnd and a nonzero group ID; non-streak gifts use their own message ID. Keys are scoped by room, sender and gift ID. Missing or invalid data is rejected visibly, never credited with a guessed amount. QueueManager deduplicates accepted gifts across restarts when SQLite is enabled even after reconnect and adapter cache expiry. Gifts apply to the oldest waiting ticket or become pending credit for a later explicit comment. 1–9 units = PRIORITY (3 cards), 10+ = PREMIUM (5 cards); FREE remains available, two paid then one FREE, no active-reading mutation or draw bias. Pending credit and accepted-event history persist in SQLite at runtime. No real room test has been performed.

## P4.4 — Automatic Reading Runner (2026-12-31)

P4.4 adds a server-owned TarotAutoRunner. Default MANUAL; enable AUTO from Dashboard only when no manual reading is active. Open /tarot-live and enable Luna voice to claim a single overlay lease; AUTO waits for that ready overlay and a queued ticket. Phases PREPARE (personalized greeting/question and shuffle), DEAL (one authorized card at a time), PRESENT (all revealed reading sentences), CLOSE (closing animation) require completion acknowledgement from the owner socket with exact reading ID, step ID, phase and authorized count. Duplicate, stale, wrong-socket and invalid acknowledgements cannot advance. PAUSE lets the current step finish but does not issue another step until RESUME. On voice failure, overlay loss or timeout (120s prepare, 45s deal/close, 600s narration), AUTO pauses with the active ticket preserved; switch MANUAL to recover explicitly. Manual Next/Reveal/Finish are server-blocked in AUTO, including paused mode. No timed fallback silently marks a reading complete. Queue order, gifts, fairness and random card selection stay unchanged. Narration requires enabled browser audio and local VAIS1000; actual browser/WebGL/audio and real LIVE verification are pending. The lease is coordination, not authentication; localhost only.

## P4.5 — SQLite persistence (2026-12-31)

P4.5 local persistence: Node 22.13+ (22.x) or 24+ built-in node:sqlite. Runtime opens data/tarot.sqlite by default (TAROT_DB_PATH override); createGameServer without a path stays in-memory for isolated tests. Single backend writer, WAL, synchronous FULL, versioned checkpoint and optimistic revision check. Each accepted request/gift and start/reveal/finish commits the checkpoint and relevant journal/history in one transaction before returning success. Failed writes roll back the in-memory mutation and return STORAGE_ERROR; restart the backend after storage errors or writer conflicts. Preserves both queues, pending balances, ticket sequences, fairness counter, accepted event IDs, active cards/orientations and authorized reveal count, last completed reading, completed count, accepted-gift journal, completed readings and participant IDs/nicknames. Normal chat, avatars and full viewer roster are not stored. The checkpoint contains growing accepted IDs and is rewritten per mutation; this is a single-process MVP, not a high-throughput multi-instance database. AUTO/MANUAL preference persists, but AUTO always restores paused with no overlay lease. If a reading was active, switch MANUAL and finish the preserved spread; otherwise explicitly resume after enabling overlay voice. Does not persist audio playback time or claim exact-once narration. Dashboard loads the last 20 readings and gifts and counts via /api/tarot/history. Database and WAL are ignored by Git; default directory private on Unix, no encryption, no automated retention or backup; stop backend before copying the SQLite database and any remaining WAL/SHM files, protect local backups. Backend refuses non-loopback HOST; Socket.IO checks origin; Vite denies database files. Remote authentication, retention/deletion controls, long-running load and crash/power-loss validation and real LIVE testing remain outstanding.

### P4.6 realtime diagnostics

Dashboard separates chat/gift/all feeds (80 each), labels session counters, counts completed valid gift items and reported diamond units separately from event count, and shows freshness/source of viewer statistics and last event age. Initial room data cannot overwrite a pushed viewer count received during connect. Viewer count follows TikTok roomUser packets, not join counts; a 30s stale label is a diagnostic threshold, not a guarantee of delivery. Combo credit still occurs only on final packets. Screenshots from a public room establish connectivity but not exact count parity or latency. No change to queue, database or connector version.

### P4.6 viewer count fallback

When the latest viewer statistic is at least 20 seconds old, the adapter calls the pinned connector's documented fetchRoomInfo(roomId) method, at most once per interval with exponential failure backoff up to 120 seconds. It accepts only current-viewer fields (not cumulative visits), rejects a mismatched room, ignores late results after disconnect or a newer WebSocket statistic, and does not count HTTP refreshes as live chat events. Dashboard labels WebSocket vs room-statistics source and keeps the last known value with a warning when polling fails. No reconnect or gift logic changes. Actual provider freshness and agreement with TikTok web remain to be verified in a live room.

## P4.6 — LIVE-only operator dashboard (2026-12-31)

P4.6 operator change: Tarot Dashboard now accepts live TikTok input only. Removed the simulated comment form and gift buttons; kept manual reading controls, AUTO, real event feed, queue fairness and SQLite. Runtime rejects old simulated Tarot socket requests with SIMULATION_DISABLED (even while disconnected). Internal integration tests can explicitly opt in via createGameServer({ enableTarotSimulationForTests: true }); that test-only option is not exposed through the runtime, UI or environment and is blocked while the TikTok connection is not DISCONNECTED. Existing database entries are deliberately preserved; use a separate test database if needed. Boss Battle simulation and branch main remain unchanged.

### Smart Vietnamese comment parser (P4.6)

Natural Vietnamese requests no longer require colon or pipe syntax. Recognizes nine topics (LOVE, CAREER, MONEY, FAMILY, SELF, FUTURE, STUDY, FRIENDSHIP, GENERAL), including common abbreviations and name/date prefixes. Specific topics outrank broad time wording; first specific mention wins. Explicit legacy commands remain valid. Recognizable profile prefixes, dates and contact numbers are stripped from the queued question; dates are not used for readings. Raw incoming chat may remain in the operator-only transient event feed; name removal is heuristic and cannot guarantee anonymization of arbitrary text. Ordinary chat and room logistics are ignored; unsupported high-stakes prediction requests are rejected. Study and friendship have contextual spreads and card lenses; GENERAL uses broad future lenses with its own spread. Existing gift mapping, five-second cooldown, distinct valid ticket policy, and SQLite unchanged. Rules are local and heuristic, not an LLM or universal semantic recognition. Real-room validation pending.
