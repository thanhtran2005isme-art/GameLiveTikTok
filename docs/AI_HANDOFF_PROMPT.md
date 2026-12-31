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


## P3 current state — Madame Luna V1
- Original procedural Three.js host: `src/tarot/TarotReaderModel.js`.
- React canvas wrapper: `src/tarot/TarotReaderCanvas.tsx`.
- Overlay stage: `src/tarot/TarotHostStage.tsx`.
- Preview route: `/tarot-host-test`; includes Idle, Shuffle, Draw/Deal/Reveal and GLB export.
- Character uses original meshes, articulated arm/hand joints, silver curls, glasses, witch hat and velvet robe; scene includes deck/table/candles/crystal ball.
- GLB export contains sampled transform clips, not a skinned armature. Face rig, finger rig and professional sculpting remain future refinements.
- Browser visual quality and TikTok LIVE Studio capture have not yet been manually checked.


P3 prototype CI: [run 52713823473](https://github.com/thanhtran2005isme-art/GameLiveTikTok/actions/runs/52713823473) passed 96/96 tests, typecheck, production build, startup smoke and Windows launcher smoke. This does not validate browser visuals or actual 3D model rendering.

## Original 3D host V1 — Madame Luna
- Replaces the Zoro placeholder with original procedural Three.js meshes, materials, articulated hands, a held deck and animated draw/deal/turn sequence. No external character assets.
- Preview: `/tarot-host-test` (Idle, Shuffle, five target positions, Draw/Deal/Reveal, export GLB). Export uses sampled transform animation clips, not a skinned armature; the exported file can be edited in Blender.
- The live overlay keeps server-authoritative reveal counts and CSS card faces; the 3D hand/card prop is visual only. WebGL failures retain the HTML card display.
- This is a stylized V1; browser visual approval, finger articulation, lip sync and production-grade sculpting are not complete. CI and visual verification must be reported separately.
