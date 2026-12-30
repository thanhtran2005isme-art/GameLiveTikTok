# Development Log

## 2026-12-30 — Session 01: Define Tarot LIVE queue and reading tiers

**User clarification:**
- FREE viewers must also receive three cards.
- A 1-coin gift should move the request into the priority queue.
- A 10-coin gift should unlock a higher tier: five cards and a more detailed explanation.
- There is no limit on how many times a viewer may receive a reading.
- Queue fairness is two priority readings followed by one free reading.
- If no priority requests are waiting, process free requests FIFO.

**Recorded specification:**
- FREE: 3 cards, FIFO.
- PRIORITY: 1–9 coins by default, 3 cards, priority lane.
- PREMIUM: >=10 coins by default, 5 cards, detailed reading, ahead of PRIORITY.
- Two paid tickets then one FREE if FREE is waiting; if one lane is empty, continue the other.
- Each request is a separate ticket; no per-user quota.
- Gift affects queue tier and spread depth only, never card draw bias.

**Current state:** product specification documented on `tiktok-live-game-2`. Queue manager and Tarot UI have not yet been implemented.

**Next:** implement QueueManager and acceptance tests before starting the 3D scene.
