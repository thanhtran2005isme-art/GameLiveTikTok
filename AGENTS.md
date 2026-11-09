# Instructions for contributors and AI agents

Before changing code, read:
1. docs/NEXT_STEPS.md — current handoff and next task.
2. docs/PROJECT_STATUS.md — authoritative implementation/test status.
3. docs/ARCHITECTURE.md — current and target architecture.
4. docs/DEVELOPMENT_LOG.md — previous work sessions.
5. docs/DECISIONS.md — accepted product/technical decisions.
6. The relevant specialist document.

## Project invariants
- Browser game runs on streamer PC; Dashboard is / and capture-only Game Display is /game.
- Game output is landscape 16:9 and captured using TikTok LIVE Studio.
- MVP 2.6: PLAYER and BOSS both create full Zoro fighters. Each side has equal HP and role stats. No privileged 25k-HP attacking NPC remains. Read docs/MVP-2.6.md before changing combat.
- Backend owns match state. Do not move damage, HP, cooldown or result decisions into React/Phaser.
- TikTok events must be normalized by an adapter before reaching GameEngine.
- Keep SimulationAdapter operational even when a TikTok connector is unavailable.
- Do not claim TikTok LIVE is connected. No real TikTok adapter exists yet.
- Never commit cookies, session IDs, access tokens or other secrets.
- Backend currently binds to 127.0.0.1 and has no admin authentication. Do not expose it to LAN/Internet without adding proper authentication and authorization.
- Current game data is in memory; restarting backend resets the match.

## Before editing
- Inspect current main branch and actual code.
- Keep docs and code consistent.
- Do not recreate already implemented MVP 1 or MVP 2 scaffolding.
- Record significant technical/product decisions in docs/DECISIONS.md.

## End-of-session checklist
1. Run npm test.
2. Run npm run typecheck.
3. Run npm run build.
4. Perform relevant manual tests when possible.
5. Record exact test results; CI success is not proof of manual Windows/LIVE Studio verification.
6. Update docs/PROJECT_STATUS.md, NEXT_STEPS.md, DEVELOPMENT_LOG.md, CHANGELOG.md and relevant specialist docs.
7. Update root README.md when setup or product status changes.
8. Commit code and documentation with a clear message.

Use docs/templates/SESSION_LOG_TEMPLATE.md for new work-session entries.
