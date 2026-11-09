# Next steps and project handoff

> **Read this file first when resuming the project.** This is the authoritative next-work list. Historical work details belong in DEVELOPMENT_LOG.md.

## Current verified handoff — 2026-11-09

- **Project:** Boss Battle LIVE
- **Repository:** https://github.com/thanhtran2005isme-art/GameLiveTikTok
- **Required working branch:** \`main\` only. Do not create branches, worktrees, or PRs. Commit directly to main after validation.
- **Main HEAD at this handoff:** \`7f64399ff3631819434454e5969f0b8e2f52f152\`
- **Merged PR #1:** MVP 2.6 symmetric Player-vs-Boss PvP — merge commit \`cb0cb0083480945e96198eb1a1d8b0100b0ed43c\`.
- **Merged PR #2:** MVP 3 TikTok LIVE adapter foundation — merge commit \`7f64399ff3631819434454e5969f0b8e2f52f152\`.
- **Latest main CI:** [run 42575258328](https://github.com/thanhtran2005isme-art/GameLiveTikTok/actions/runs/42575258328) — 39/39 tests passed, TypeScript passed, production build passed.
- **Current product state:** symmetric PvP and TikTok adapter foundation are in main. No real TikTok LIVE session has been verified.
- **Manual acceptance:** browser/Spine/WebGL/16:9/LIVE Studio checks remain outstanding.

## Next work — execute in this order

### P0 — Manual acceptance of merged MVP 2.6 presentation

Do not start another large feature until this acceptance pass is complete or the user explicitly reprioritizes it.

1. On Windows, sync the existing main branch and start with \`run.bat\` or \`npm run dev\`.
2. Open Dashboard at \`http://127.0.0.1:5173/\` and Game Display at \`http://127.0.0.1:5173/game\`.
3. Exercise 1v1, 3v3 and 6v6. Confirm both Player and Boss joins create actual Zoro fighters; faction lock, role assignment, auto-combat, cooldowns, healing, shields, Energy and both Ultimates behave symmetrically.
4. Exercise more than six living fighters per side. Confirm the six visible slots rotate without dropping participants from server-side combat or the leaderboard.
5. Inspect Spine animation ordering and terminal states (dead/win/lose), feet/ground anchoring, facing/mirroring, name/HP/role labels, and target-specific ATTACK/HEAL/DEFEND/Ultimate effects.
6. Test the 16:9 Game Display at 1366×768 and 1920×1080, plus a narrower viewport. Confirm no horizontal page scroll, clipped fighters, overlapping HUD, or right-edge cropping.
7. Test up to 12 concurrent Spine/WebGL fighter instances. Record browser, machine/GPU, FPS or observed performance, console errors and any texture/rendering defects.
8. Capture only \`/game\` in TikTok LIVE Studio using Window Capture. Inspect the actual stream preview, not only the browser window.
9. Test reset, browser refresh/reconnect and Dashboard/Game Display snapshot synchronization.
10. Record each check as PASS / FAIL / NOT RUN with evidence. Do not mark manual acceptance complete from CI alone.

**P0 exit criteria:** the above checks pass on the target Windows/browser/streaming setup, or every failure has a reproducible issue and an agreed remediation plan.


**P0 automated regression extension (2026-11-09):** The Socket.IO integration suite now checks 1v1, 3v3, 6v6 and 8v8 authoritative rosters, newly connected/reconnected Game Display snapshots, and reset consistency. This is automated protocol coverage only: Windows browser, 16:9 visual layout, Spine/WebGL GPU/FPS and TikTok LIVE Studio capture are still **NOT RUN** in this session. Keep P0 as the highest-priority open gate until manual evidence is recorded.


**Verified P0 protocol regression CI (2026-11-09):** [run 42578555402](https://github.com/thanhtran2005isme-art/GameLiveTikTok/actions/runs/42578555402) on commit `4a826b79b8347e813851cbc7b0edfa63f67a73b1` — `npm test` **40/40 passed**, `npm run typecheck` **passed**, `npm run build` **passed**. Windows browser/Spine/GPU/LIVE Studio manual checks remain **NOT RUN**.

### P1 — Owner decision on the optional TikTok connector license

- Candidate: \`tiktok-live-connector@2.5.0\`.
- Its package metadata declares **AGPL-3.0-only**.
- The package is not in \`package.json\` or \`package-lock.json\`; the runtime bridge is optional/dynamically loaded.
- Do not install, add, vendor, or distribute it until the repository owner explicitly accepts the license obligations.
- If the owner rejects the license, research alternative providers/connectors with compatible terms and present trade-offs before integrating one.
- Do not make a legal or licensing decision on the owner's behalf.

### P2 — Controlled TikTok LIVE acceptance (only after license/provider approval)

If and only if the owner approves a compatible connector:

1. Follow the exact setup in [TIKTOK_INTEGRATION.md](TIKTOK_INTEGRATION.md); keep \`TIKTOK_LIVE_AUTO_CONNECT=false\` for manual control.
2. Configure only the public channel username in the server-side \`.env\`. Keep signing keys server-side. Never request or store TikTok cookies/session IDs.
3. Connect to a LIVE controlled by the developer and verify CONNECTED state, room ID, CHAT command routing, LIKE totals/milestones and completed GIFT streak telemetry.
4. Test duplicate/reordered events, missing IDs, ordinary chat, network loss/recovery, stream end and bounded reconnect.
5. Disconnect TikTok and prove Simulation Mode continues to work normally.
6. Record real event fixtures only after sanitizing them; never commit personal data or credentials.

**Important:** real gifts remain telemetry-only. Do not grant Energy or gameplay advantages until a per-gift ID/value/streak/faction balance table is explicitly approved and tested.

### P3 — Product hardening (after the acceptance gates)

- Keep the server on \`127.0.0.1\`. Before any LAN/Internet exposure, design and test admin authentication, authorization, origin policy and deployment controls.
- Define persistence requirements before adding a database: match history, player identity, retention, reset semantics and recovery behavior.
- Add production observability and load/performance tests based on measured requirements.
- Do not expand MEMBER/FOLLOW/SHARE/VIEWER_COUNT into gameplay without verified payloads and an approved product rule.

## Start-of-session protocol

1. Read [AGENTS.md](../AGENTS.md), this file, [PROJECT_STATUS.md](PROJECT_STATUS.md), [AI_HANDOFF_PROMPT.md](AI_HANDOFF_PROMPT.md), [ARCHITECTURE.md](ARCHITECTURE.md), [DECISIONS.md](DECISIONS.md), and the relevant specialist document.
2. Inspect actual repository state, latest remote main SHA, working tree and current CI. Do not assume this handoff SHA is still HEAD.
3. Follow the direct-main-only Git workflow in AGENTS.md. Preserve any existing uncommitted work.
4. Select the highest-priority unfinished task above. Confirm acceptance criteria before coding.
5. Inspect the actual code path and tests; do not duplicate already implemented behavior.
6. Add/update regression tests, implement the smallest complete change, and run all quality gates.
7. Update status, next steps, development log, changelog and specialist docs.
8. Commit directly to main. No branch and no PR.

## Local development

Requirements: Node.js \`^20.19.0 || >=22.12.0\`.

~~~bash
npm ci
npm run dev
~~~

On Windows, \`run.bat\` starts the same combined development workflow.

- Dashboard: http://127.0.0.1:5173/
- Game Display: http://127.0.0.1:5173/game
- Zoro animation gallery: http://127.0.0.1:5173/zoro-test
- Health through Vite proxy: http://127.0.0.1:5173/api/health
- Direct backend health: http://127.0.0.1:3001/api/health

Quality gates:

~~~bash
npm test
npm run typecheck
npm run build
~~~

## Current limitations and non-negotiable safeguards

- TikTokAdapter foundation exists, but optional connector package installation is blocked on explicit AGPL-3.0-only approval.
- No controlled real TikTok LIVE session has been tested.
- LIKE and GIFT are telemetry only; real GIFT must not grant Energy.
- Spine/WebGL and TikTok LIVE Studio visual/performance acceptance is still pending.
- Game state is in backend memory; restarting the backend resets the match.
- Backend has no admin authentication and must remain loopback-only.
- Keep SimulationAdapter functional independently of TikTok.
- Earlier Boss-raid / 25k-HP NPC / Boss-supporter-only instructions are historical and superseded by [MVP-2.6.md](MVP-2.6.md).

## End-of-session reporting

Report:
- What changed and why.
- Files/modules affected.
- Exact test commands and pass/fail counts.
- Manual checks performed and evidence; clearly state NOT RUN when not performed.
- Security, licensing, compatibility and regression risks.
- Commit SHA on main.
- The next single highest-priority task.

Do not claim completion if any required gate is unverified.