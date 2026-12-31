# Instructions for contributors and AI agents — Tarot LIVE

## Branch and Git workflow

- Work on the separately authorized branch `tiktok-live-game-2`.
- Keep the existing Boss Battle project on `main` unchanged. Do not merge Tarot into `main` unless explicitly requested.
- Do not create more branches or pull requests for routine work. Commit focused, validated changes directly to `tiktok-live-game-2`.
- Inspect branch HEAD and working tree at session start. Preserve uncommitted work.
- Never force-push, rewrite history, reset a dirty tree or run destructive cleanup.

## Runtime environment

- Primary operator environment: native Windows + TikTok LIVE Studio; supported Node.js 22.13+ (22.x) or 24+.
- Keep Linux compatibility and CI. Use Windows commands in current operator instructions, and keep `run.bat` functional.

## Required reading

Read `docs/NEXT_STEPS.md`, `docs/PROJECT_STATUS.md`, `docs/AI_HANDOFF_PROMPT.md`, `docs/ARCHITECTURE.md`, `docs/DECISIONS.md`, `docs/DEVELOPMENT_LOG.md` and `docs/TAROT_LIVE_SPEC.md` before changing code.

## Accepted business rules

- FREE: three cards, FIFO, no gift required.
- PRIORITY: 1–9 gift coins by default, three cards.
- PREMIUM: 10+ gift coins by default, five cards and detailed interpretation.
- PREMIUM is served before PRIORITY; FIFO within each paid tier.
- At most two paid readings while FREE is waiting, then one FREE.
- If one queue is empty, continue the non-empty queue.
- Unlimited requests per viewer; every valid request is a distinct ticket.
- Duplicate event IDs are technical deduplication only.
- Gift applies to the viewer's oldest waiting request. If none waits, hold credit for their next request or create a ticket only when explicit topic and question are available.
- A gift never mutates the active reading.
- Gift tier affects queue priority and reading depth only; it must not bias card selection.
- Do not ask for full legal name, date of birth, phone number or address in public chat.

## Technical boundaries

- QueueManager is a pure domain module; it must not depend on React, Socket.IO, Phaser, Three.js or TikTok SDKs.
- The server owns queue and reading state. Clients render server-authoritative snapshots.
- Use stable platform IDs as strings and validate untrusted inputs.
- Keep event ID deduplication and queue behavior deterministic and tested.
- Tarot operator runtime is LIVE-only. Keep simulation as an internal automated-test fixture, not a dashboard input. Do not connect real TikTok LIVE until explicitly requested.
- Never commit credentials or expose an unauthenticated local backend to the network.

## Required verification

Run `npm test`, `npm run typecheck` and `npm run build`. Add tests for normal, boundary, duplicate, invalid and fairness behavior. Do not claim browser/3D/LIVE Studio checks unless performed. Update README and project docs. Report commit SHA, tests, manual checks and remaining risks.
