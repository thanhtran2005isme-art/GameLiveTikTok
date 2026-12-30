# AI handoff — Tarot LIVE

- Repository: https://github.com/thanhtran2005isme-art/GameLiveTikTok
- Required branch: `tiktok-live-game-2`
- Development OS: Zorin OS / Linux; Node.js 22.
- Keep `main` unchanged; it remains the Boss Battle project.
- Read AGENTS.md and current project docs before each work session.

## Accepted rules

- FREE: 3 cards, FIFO, no gift required.
- PRIORITY: 1–9 gift coins, 3 cards.
- PREMIUM: 10+ gift coins, 5 cards and detailed interpretation.
- PREMIUM before PRIORITY; FIFO within a tier.
- At most two paid readings while FREE is waiting, then one FREE.
- If paid is empty, serve FREE FIFO. If FREE is empty, continue paid.
- Unlimited requests per viewer; every valid request is a distinct ticket.
- Duplicate event IDs are technical deduplication only.
- Gift applies to the viewer's oldest waiting ticket. If no waiting ticket exists, hold credit for the next request unless explicit topic and question allow creating a ticket immediately.
- A gift received during an active reading never changes that active ticket.
- Gift tier affects queue priority and reading depth only, never card selection or positivity.
- Public comments must not require full legal name, birth date, phone or address.

## Current implementation

- Specification: `docs/TAROT_LIVE_SPEC.md`.
- Shared types: `shared/tarot-types.ts`.
- Queue engine: `server/src/tarot/QueueManager.ts`.
- Queue tests: `server/src/tarot/QueueManager.test.ts`.
- Queue Manager is a domain-only module and is not yet wired into server runtime, Socket.IO or UI.
- TarotDeck, ReadingEngine, Tarot simulation UI, 3D host and card dealing are not implemented.
- Real TikTok LIVE event integration is not active.
- Latest implementation commit: `3b47b01a8b9efba85b6b71506fdb9611ad08bc24`.
- CI [run 52694276117](https://github.com/thanhtran2005isme-art/GameLiveTikTok/actions/runs/52694276117) passed 67/67 tests, typecheck, production build and Windows launcher smoke.

## Next work

1. Implement TarotDeck and ReadingEngine with unbiased draws.
2. Add Simulation Mode comments and coin-valued gifts.
3. Wire QueueManager into a server-authoritative Tarot session and Socket.IO.
4. Build Tarot admin dashboard and 9:16 live overlay.
5. Add the 3D host and synchronized one-by-one card dealing.
6. Evaluate TikTok event integration only after simulation acceptance and explicit owner approval.

Always separate automated CI from manual browser/3D/LIVE Studio verification.

 
## Current P1 baseline — 2026-12-30
- TarotDeck: `server/src/tarot/TarotDeck.ts`, 78 cards (22 Major, 56 Minor).
- Card faces: 78 original local SVGs in `public/assets/tarot/cards/`.
- ReadingEngine: `server/src/tarot/ReadingEngine.ts`; FREE/PRIORITY draw 3, PREMIUM draws 5.
- Topics: LOVE, CAREER, MONEY, FAMILY, SELF, FUTURE.
- PREMIUM has extra per-position context and a longer reflective prompt.
- Latest code commit: `15198bc8d2604249534d715a5ce74bdccfddc8c3`.
- CI [run 52698191864](https://github.com/thanhtran2005isme-art/GameLiveTikTok/actions/runs/52698191864) passed 85/85 tests, typecheck, production build and Windows launcher smoke.
- Next: implement the Tarot Simulation Mode server session and connect QueueManager + ReadingEngine; do not start the 3D host before that server flow is testable.
