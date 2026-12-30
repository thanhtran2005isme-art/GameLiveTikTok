# Project status — Tarot LIVE

**Date:** 2026-12-30  
**Branch:** `tiktok-live-game-2`  
**Environment:** Zorin OS / Linux, Node.js 22  
**Phase:** P1 Tarot deck and reading engine implemented; P2 Simulation Mode next.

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
| Card metadata | Done | VI/EN names, upright/reversed keywords and meanings |
| Card artwork | Done | 78 original local SVG faces |
| Secure draw | Done | crypto.randomInt + partial Fisher–Yates |
| ReadingEngine | Done | 3/5 cards, orientation, topic interpretation and extra PREMIUM detail layer |
| Topics | Done | LOVE, CAREER, MONEY, FAMILY, SELF, FUTURE |
| Tests | Added | Deck asset and reading tests; CI pending |

## CI evidence

[Run 52698191864](https://github.com/thanhtran2005isme-art/GameLiveTikTok/actions/runs/52698191864) on commit `15198bc` passed:
- 85/85 unit/integration tests, 0 failures.
- Development startup smoke.
- TypeScript typecheck.
- Vite production build.
- Windows launcher smoke.

## Not implemented

- Queue and reading engine are not wired into server runtime, Socket.IO or UI.
- Tarot comment/gift Simulation UI.
- Admin Dashboard and 9:16 live overlay.
- 3D host, deck prop, dealing and flip animation.
- Real TikTok LIVE event integration.

## Next

Implement a server-authoritative Tarot Simulation Mode with comments, coin-valued gifts, queue snapshots, start/finish reading and overlay state.
