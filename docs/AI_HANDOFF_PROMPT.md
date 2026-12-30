# AI handoff — Tarot LIVE

- Repository: https://github.com/thanhtran2005isme-art/GameLiveTikTok
- Required branch: `tiktok-live-game-2`.
- Development OS: Zorin OS / Linux; Node.js 22.
- Keep `main` unchanged; it remains the Boss Battle project.
- Read `AGENTS.md` and current project docs before changing code.

## Accepted product rules

- FREE: 3 cards, FIFO, no gift required.
- PRIORITY: gift value 1–9 coins by default, 3 cards.
- PREMIUM: gift value 10+ coins by default, 5 cards and detailed interpretation.
- PREMIUM before PRIORITY; FIFO within a tier.
- At most two paid readings while FREE is waiting, then one FREE.
- If a lane is empty, continue the other.
- Unlimited requests per viewer; every valid request is a separate ticket.
- Gifts upgrade the oldest waiting ticket; if none waits, gift credit is held for the next request.
- Gifts never mutate an active reading or bias card selection.

## Current implementation

- Queue: `server/src/tarot/QueueManager.ts`.
- Deck: `server/src/tarot/TarotDeck.ts` (78 cards, 78 original SVG assets).
- Reading engine: `server/src/tarot/ReadingEngine.ts`.
- Server session: `server/src/tarot/TarotSession.ts`.
- Runtime and Socket.IO: `server/src/createGameServer.ts`.
- Dashboard: `src/tarot/TarotDashboard.tsx` at `/`.
- Live overlay: `src/tarot/TarotLiveOverlay.tsx` at `/tarot-live`.
- Legacy Boss Battle dashboard: `/boss`; game display: `/game`.
- Local Simulation Mode only. Real TikTok LIVE integration is disabled.

## P2 behavior

- Comment registers nickname + topic + question as a FREE request.
- Simulated gifts carry coin value and repeat count.
- Server derives a stable synthetic user ID from nickname.
- QueueManager handles tier upgrades and 2-paid-to-1-free fairness.
- Next starts a reading; Reveal Next advances one card; Finish completes the ticket.
- The live overlay receives server snapshots and displays only revealed cards.
- Queue/session state is in memory; restart clears it.
- Keep the backend bound to localhost. Do not expose unauthenticated admin controls to a public network.

## Next work — P3

Build the 3D host and synchronized dealing:
1. Load the rigged character model and verify its animation clips.
2. Add idle, shuffle, draw, deal and reveal states.
3. Align card objects with the model's hand/table anchors.
4. Drive each reveal animation from server-authoritative `revealedCardCount`.
5. Preserve the 9:16 non-3D overlay fallback.

## Verification

Run `npm test`, `npm run typecheck` and `npm run build`. Report CI results separately from manual browser/WebGL/TikTok LIVE Studio checks. Do not claim a 3D or LIVE Studio test passed unless actually performed.

## P2 verification
- Latest P2 implementation commit: `90d6852b608347de6bcfbcdfc45710994ed9be1c`.
- CI [run 52700683366](https://github.com/thanhtran2005isme-art/GameLiveTikTok/actions/runs/52700683366) passed 96/96 tests, typecheck, production build, startup smoke and Windows launcher smoke.
- Manual browser, visual 9:16 composition and TikTok LIVE Studio capture are still to be checked by the project owner.
