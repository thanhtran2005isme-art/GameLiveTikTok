# Instructions for contributors and AI agents

Before changing code, read these files in order:
1. [docs/NEXT_STEPS.md](docs/NEXT_STEPS.md) — current handoff and next task.
2. [docs/PROJECT_STATUS.md](docs/PROJECT_STATUS.md) — authoritative current status.
3. [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) — code boundaries and data flow.
4. [docs/DEVELOPMENT_LOG.md](docs/DEVELOPMENT_LOG.md) — previous work sessions.
5. [docs/DECISIONS.md](docs/DECISIONS.md) — accepted product and technical decisions.
6. Read the specialist document relevant to the task.

## Rules
- Inspect actual code before claiming a feature exists.
- Distinguish Implemented, Verified, Planned and Not started.
- Demo buttons are simulations, not real TikTok integration.
- Do not claim manual Windows testing based only on CI.
- Preserve the agreed direction: browser game, landscape 16:9, separate Game Display, TikTok LIVE Studio capture.
- Never commit TikTok cookies, session IDs, tokens or secrets.
- Keep TikTok payloads behind an adapter; game rules consume normalized events.
- Use Simulation Mode when a LIVE session is unavailable.
- Record significant product/architecture changes in DECISIONS.md.

## End-of-session documentation
After each meaningful session, update:
1. PROJECT_STATUS.md — current features and test status.
2. NEXT_STEPS.md — next actions, priorities and blockers.
3. DEVELOPMENT_LOG.md — work performed in the session.
4. CHANGELOG.md — notable committed changes.
5. The relevant specialist document.
6. Root README.md if setup or project status changed.

Use docs/templates/SESSION_LOG_TEMPLATE.md.

## Before finishing
- Run `npm run typecheck`.
- Run `npm run build`.
- Run relevant manual tests when possible.
- Record tests passed, failed or not run.
- Do not mark a checklist item complete without evidence.
