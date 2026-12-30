# Project status — Tarot LIVE

**Date:** 2026-12-30  
**Branch:** `tiktok-live-game-2`  
**Repository:** https://github.com/thanhtran2005isme-art/GameLiveTikTok  
**Development environment:** Zorin OS / Linux  
**Product phase:** Accepted specification; implementation not yet started.

## Accepted product rules

- FREE: 3 cards, FIFO.
- PRIORITY: gift value 1–9 coins by default; 3 cards; paid queue.
- PREMIUM: gift value >=10 coins by default; 5 cards; detailed reading; ahead of PRIORITY.
- Fairness: at most two paid readings consecutively while FREE requests are waiting, then one FREE reading.
- If there is no paid request, continue FREE FIFO. If there is no FREE request, continue paid queue.
- No per-user reading limit. Every valid request is a separate ticket.
- Gifts change queue priority and spread depth only; they do not bias the card draw or force a positive result.
- TikTok integration is not active. Build and verify Simulation Mode first.
- Full details and acceptance criteria: [TAROT_LIVE_SPEC.md](TAROT_LIVE_SPEC.md).

## Inherited code warning

This branch was created from the existing Boss Battle repository. The current source tree still contains Boss Battle / Phaser / Spine code. It is not yet the Tarot runtime. Do not claim Tarot features are implemented until the new queue engine, reading engine, admin UI and live overlay exist and have tests.

## Next deliverable

Implement the deterministic queue manager and shared Tarot request types, with tests for:
- FREE FIFO;
- PRIORITY FIFO;
- PREMIUM ahead of PRIORITY;
- 2 paid : 1 free fairness;
- empty-lane fallback;
- repeated requests from the same viewer;
- gift-based tier upgrades;
- duplicate event ID idempotency.
