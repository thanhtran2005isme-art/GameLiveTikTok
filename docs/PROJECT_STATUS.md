# Project status — Tarot LIVE

**Date:** 2026-12-30  
**Branch:** `tiktok-live-game-2`  
**Environment:** Zorin OS / Linux, Node.js 22  
**Phase:** P4.1–P4.4 implemented. Browser AUTO and real-LIVE validation pending.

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
| Tarot Dashboard | Done | Comment form, gift simulator, two queues and admin controls |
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
- Persisted event history; current activity feed is in memory.
- Persistent database storage; queue state is in memory and resets when the server restarts.
- Authentication for remote administration; keep the backend bound to localhost during simulation.

## Next

Run a controlled P4.1 connection test while the owner's TikTok account is LIVE. Confirm user ID, avatar, comments, gift combo final packets and viewer count. Verify valid comments enter FREE, ordinary chat does not, verify real gift mapping, test P4.4 automatic reading in the browser, then address P4.5 persistence.


## P4.2

P4.2 accepts explicit Vietnamese commands (`bói tình yêu: câu hỏi`, `bói sự nghiệp: câu hỏi`, `bói tài chính: câu hỏi`, `bói gia đình: câu hỏi`, `bói bản thân: câu hỏi`, `bói tương lai: câu hỏi`) with or without accents, plus documented topic aliases such as `LOVE | câu hỏi`. Normal chat remains in the feed. Questions must contain a letter or digit, be nonempty and at most 500 characters. The adapter requires a stable platform user ID, message ID and room ID; nickname and username are not queue identities. Valid requests enter the existing server-authoritative queue as `tiktok:<platform ID>`. The adapter enforces a 5-second per-user interval between accepted live requests, not a lifetime or session quota; users may submit again after the interval. QueueManager still deduplicates accepted event IDs for the server lifetime, including after adapter dedupe expiry/reconnect. P4.3 now applies validated real gifts to the queue. Real-room validation is pending.

P4.2 CI: [run 52973174376](https://github.com/thanhtran2005isme-art/GameLiveTikTok/actions/runs/52973174376) on `d4e36dc` passed 131/131 tests, TypeScript, production build, development startup smoke and Windows launcher smoke. Fake connector payloads only; real TikTok LIVE and browser UI validation remain pending.


## P4.3

P4.3 maps completed live gifts to the same `tiktok:<platform ID>` identity as live comments via the server-only `TarotSession.applyLiveGift()`. `TikTokGiftNormalizer.ts` validates gift type, ID, repeat count (1–100000), positive integer diamondCount and a safe integer product. The internal tier unit uses diamondCount × repeatCount as reported by the connector; it is not a payout or verified purchase price. Streakable gifts require repeatEnd and a nonzero group ID; non-streak gifts use their own message ID. Keys are scoped by room, sender and gift ID. Missing or invalid data is rejected visibly, never credited with a guessed amount. QueueManager deduplicates accepted gifts for the server lifetime even after reconnect and adapter cache expiry. Gifts apply to the oldest waiting ticket or become pending credit for a later explicit comment. 1–9 units = PRIORITY (3 cards), 10+ = PREMIUM (5 cards); FREE remains available, two paid then one FREE, no active-reading mutation or draw bias. Pending credit and event history remain in RAM. No real room test has been performed.

P4.3 CI: [run 52974924530](https://github.com/thanhtran2005isme-art/GameLiveTikTok/actions/runs/52974924530) on `132e5d8` passed 137/137 tests, TypeScript, production build and development startup smoke. Windows launcher smoke passed. Real TikTok LIVE payloads and browser UI still require validation.

## P4.4 — Automatic Reading Runner (2026-12-31)

P4.4 adds a server-owned TarotAutoRunner. Default MANUAL; enable AUTO from Dashboard only when no manual reading is active. Open /tarot-live and enable Luna voice to claim a single overlay lease; AUTO waits for that ready overlay and a queued ticket. Phases PREPARE (personalized greeting/question and shuffle), DEAL (one authorized card at a time), PRESENT (all revealed reading sentences), CLOSE (closing animation) require completion acknowledgement from the owner socket with exact reading ID, step ID, phase and authorized count. Duplicate, stale, wrong-socket and invalid acknowledgements cannot advance. PAUSE lets the current step finish but does not issue another step until RESUME. On voice failure, overlay loss or timeout (120s prepare, 45s deal/close, 600s narration), AUTO pauses with the active ticket preserved; switch MANUAL to recover explicitly. Manual Next/Reveal/Finish are server-blocked in AUTO, including paused mode. No timed fallback silently marks a reading complete. Queue order, gifts, fairness and random card selection stay unchanged. Narration requires enabled browser audio and local VAIS1000; actual browser/WebGL/audio and real LIVE verification are pending. The lease is coordination, not authentication; localhost only.

P4.4 CI: [run 52976626948](https://github.com/thanhtran2005isme-art/GameLiveTikTok/actions/runs/52976626948) on `58dbb82` passed 144/144 tests, TypeScript, production build, development startup smoke and Windows launcher smoke. Runner and fake socket acknowledgements verified; real browser/WebGL animation, audio playback, OBS and TikTok LIVE are not verified. Animation completion uses the existing stage cue-duration timers plus actual narration promise completion; no server time-based advancement on missing acknowledgements.
