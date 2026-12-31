# Project status — Tarot LIVE

**Date:** 2026-12-30  
**Branch:** `tiktok-live-game-2`  
**Environment:** Zorin OS / Linux, Node.js 22  
**Phase:** P2 complete; revised P3 host checked in Chrome WebGL. LIVE Studio capture remains pending.

## Accepted rules

- FREE: 3 cards, FIFO.
- PRIORITY: 1–9 coins by default; 3 cards.
- PREMIUM: 10+ coins by default; 5 cards and detailed interpretation; ahead of PRIORITY.
- Two paid readings, then one FREE if FREE is waiting.
- If a lane is empty, continue the other lane.
- No per-user reading limit; every valid request is a separate ticket.
- Gifts upgrade the oldest waiting request; if none waits, credit the next request.
- Gifts never mutate the active reading or bias card selection.
- Real TikTok LIVE integration is not active. Simulation Mode comes first.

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
| 9:16 Live Overlay | Done | Single portrait scene with ample capture margins, synchronized captions, and active-card highlights on the table and spread |
| Host stage | P3 | Grab3D Mrs. Claus adapted as Luna with plum velvet, crescent brooch and seven clips |
| 3D card presentation | P3 | Card prop draws, travels and turns in WebGL; HTML card flips on the timed reveal cue |
| Articulated 3D host | P3 | Palm-supported deck, three tabletop riffles, persistent dealt cards, a hand-led flip on the felt and audio-driven mouth shapes |
| Vietnamese narration | P3 | Local VAIS1000 greeting and revealed readings, with Web Audio driving the mouth, pointing gesture and current card highlight |
| Tests | Passed locally | Queue and Socket.IO integration, local GLB retargeting, motion cues and fallback portrait |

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

## Not implemented

- Automatic voice activation after page navigation. The operator enables audio in the live overlay before starting a reading.
- Real TikTok LIVE event integration.
- Persistent database storage; queue state is in memory and resets when the server restarts.
- Authentication for remote administration; keep the backend bound to localhost during simulation.

## Next

Check performance and 9:16 capture on the TikTok LIVE Studio machine. Local Chrome verification covered the preview, GLB skin and clip metadata, and simulated portrait dealing.
