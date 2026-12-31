# Project status — Tarot LIVE

**Date:** 2026-12-30  
**Branch:** `tiktok-live-game-2`  
**Environment:** Zorin OS / Linux, Node.js 22  
**Phase:** P2 complete; original procedural 3D host V1 implemented; visual verification pending.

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
| Host stage | V1 | Original Madame Luna procedural 3D host |
| 3D card presentation | V1 | Procedural deck, table, hand joints and card animation |
| Articulated 3D host | V1 | Mesh joints and GLB export; no skin weights |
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

- Production-quality skinned rig, finger articulation and lip sync; original mesh-joint host V1 is implemented.
- Real TikTok LIVE event integration.
- Persistent database storage; queue state is in memory and resets when the server restarts.
- Authentication for remote administration; keep the backend bound to localhost during simulation.

## Next

Verify Madame Luna in the browser, refine art and movement, and test 9:16 capture.


## Original 3D host V1 — Madame Luna
- Replaces the Zoro placeholder with original procedural Three.js meshes, materials, articulated hands, a held deck and animated draw/deal/turn sequence. No external character assets.
- Preview: `/tarot-host-test` (Idle, Shuffle, five target positions, Draw/Deal/Reveal, export GLB). Export uses sampled transform animation clips, not a skinned armature; the exported file can be edited in Blender.
- The live overlay keeps server-authoritative reveal counts and CSS card faces; the 3D hand/card prop is visual only. WebGL failures retain the HTML card display.
- This is a stylized V1; browser visual approval, finger articulation, lip sync and production-grade sculpting are not complete. CI and visual verification must be reported separately.


## Madame Luna V1
- Original Three.js mesh character with silver hair curls, round gold glasses, pointed purple hat, velvet robe, articulated arms/hands and deck anchor.
- Tarot table, candles, crystal ball and ambient lights.
- Preview route `/tarot-host-test`; controls: Idle, Shuffle, target card 1–5, Draw/Deal/Reveal and Export GLB.
- Exported GLB includes sampled transform clips, not a skinned armature. Use Blender for further sculpting/rig refinement.
- Tests for geometry and motion are added. Browser visual quality, WebGL compatibility and TikTok LIVE Studio capture still require manual review.
