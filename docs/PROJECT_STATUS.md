# Project status — Tarot LIVE

**Date:** 2026-12-30  
**Branch:** `tiktok-live-game-2`  
**Environment:** Zorin OS / Linux, Node.js 22  
**Phase:** P0 Queue Manager implemented; P1 Tarot deck/reading engine next.

## Accepted rules

- FREE: 3 cards, FIFO.
- PRIORITY: 1–9 coins by default; 3 cards.
- PREMIUM: 10+ coins by default; 5 cards and detailed interpretation; ahead of PRIORITY.
- Two paid readings, then one FREE if FREE is waiting.
- If a lane is empty, continue the other lane.
- No per-user reading limit; every valid request is a distinct ticket.
- Gifts upgrade the oldest waiting request; if none waits, credit the next request.
- Gifts never mutate the active reading or bias card selection.
- Real TikTok LIVE integration is not active. Simulation Mode comes first.

## Implemented

| Module | Status | Notes |
|---|---|---|
| Shared Tarot types | Done | Topics, requests, gifts, tiers, tickets and snapshots |
| QueueManager | Done | FREE FIFO, PREMIUM > PRIORITY, 2:1 fairness |
| Gift processing | Done | Accumulation, tier upgrades, pending credit |
| Active ticket lifecycle | Done | One active ticket; gifts cannot mutate it |
| Unlimited viewer requests | Done | No per-user quota |
| Event idempotency | Done | Duplicate event IDs rejected |
| Queue tests | Done | 23 targeted QueueManager cases |

## CI evidence

[Run 52694276117](https://github.com/thanhtran2005isme-art/GameLiveTikTok/actions/runs/52694276117) on commit `3b47b01` passed:
- 67/67 unit/integration tests.
- Development startup smoke.
- TypeScript typecheck.
- Vite production build.
- Windows launcher smoke.

## Not implemented

- QueueManager is not wired into server runtime, Socket.IO or UI.
- TarotDeck and ReadingEngine.
- Tarot simulation comments/gift controls.
- Admin Dashboard and 9:16 live overlay.
- 3D host, deck prop, dealing and card flip animation.
- Real TikTok LIVE event integration.

## Next deliverable

Implement TarotDeck and ReadingEngine: unbiased card draws, no duplicate cards within one spread, upright/reversed orientation, three-card FREE/PRIORITY and five-card PREMIUM spreads.
