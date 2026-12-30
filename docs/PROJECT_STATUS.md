# Project status — Tarot LIVE

**Date:** 2026-12-30  
**Branch:** `tiktok-live-game-2`  
**Environment:** Zorin OS / Linux, Node.js 22  
**Phase:** P2 complete; P3 host/dealing prototype implemented with a 2D Spine fallback. Actual 3D character model is blocked on a GLB asset.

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
| Tarot deck | Done | 78 cards, 22 Major + 56 Minor |
| Card artwork | Done | 78 original local SVG faces |
| ReadingEngine | Done | 3/5 cards, orientation and topic interpretation |
| TarotSession | Done | Comment/gift intake, start, reveal, finish and snapshot |
| Socket.IO | Done | Tarot request, gift, admin and snapshot events |
| HTTP snapshot | Done | `GET /api/tarot/snapshot` |
| Tarot Dashboard | Done | Comment form, gift simulator, two queues and admin controls |
| 9:16 Live Overlay | Done | Receives snapshots and reveals cards one by one |
| Host stage | Prototype | Existing Hero_69 Spine 2D fallback, idle/start/deal clip mapping |
| 3D card presentation | Prototype | CSS perspective deck, table, card travel and flip |
| Rigged 3D host | Blocked | No GLB/GLTF/FBX/VRM model in repository |
| Tests | Passed | 96/96 full suite; includes session and Socket.IO integration |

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

- Actual 3D host mesh/rig and dedicated shuffle/draw/deal animation clips; current character is a 2D Spine fallback.
- Real TikTok LIVE event integration.
- Persistent database storage; queue state is in memory and resets when the server restarts.
- Authentication for remote administration; keep the backend bound to localhost during simulation.

## Next

Obtain a rigged GLB host with hand/table anchors and Idle, Shuffle, Draw/Deal and Reveal clips; replace the temporary Spine 2D fallback while keeping the existing server reveal contract.
