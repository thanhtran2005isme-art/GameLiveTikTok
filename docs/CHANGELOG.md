## 2026-11-09 — Merge MVP 2.6 and MVP 3 foundations into main
- Merged PR #1: symmetric Player-vs-Boss PvP; both factions create actual Zoro fighters with equivalent role/combat rules.
- Merged PR #2: TikTokAdapter foundation for normalized CHAT commands, LIKE milestones, completed GIFT streak telemetry, bounded reconnect and Dashboard controls.
- Merge order preserved the dependency: PR #1 first, then PR #2.
- Main CI run [42575258328](https://github.com/thanhtran2005isme-art/GameLiveTikTok/actions/runs/42575258328) passed 39/39 tests, TypeScript and production build.
- Manual browser/Spine/WebGL/12-instance/LIVE Studio acceptance remains pending.
- Optional tiktok-live-connector@2.5.0 remains uninstalled pending explicit AGPL-3.0-only license approval. Real gift Energy mapping remains disabled.
- Project workflow is now direct-to-main only; no new branches or PRs. See AGENTS.md and ADR-016.

