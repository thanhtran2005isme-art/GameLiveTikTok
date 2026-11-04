# Changelog

Notable committed changes. Detailed work-session notes are in [DEVELOPMENT_LOG.md](DEVELOPMENT_LOG.md).

## 2026-11-04

### Project documentation and handoff system
- Added docs index, current status, next steps and roadmap.
- Added architecture/product decisions, game design, UI layout and TikTok integration notes.
- Added session-log template and root AGENTS.md for AI coding agents.

### Local Boss Battle MVP scaffold
- Added React + Vite + TypeScript and Phaser 3.
- Added Dashboard and separate /game display.
- Added BroadcastChannel synchronization between browser tabs.
- Added demo arena, Boss HP, team bars, timer and placeholder avatars.
- Added JOIN / ATTACK / HEAL / DEFEND / GIFT simulation.
- Added event feed, leaderboard and battle states.

### Build
- Added GitHub Actions workflow for dependency install, typecheck and production build.
- CI run [41762944990](https://github.com/thanhtran2005isme-art/GameLiveTikTok/actions/runs/41762944990) passed on Node.js 22.

### Commit references
- [56e385a](https://github.com/thanhtran2005isme-art/GameLiveTikTok/commit/56e385ad62490cf3eb3a3c42350a27bc645dc460) — project vision README.
- [19b361f](https://github.com/thanhtran2005isme-art/GameLiveTikTok/commit/19b361f5af84cb503127f54a708e5ee680311fa2) — MVP 1 source scaffold.
- [09e73da](https://github.com/thanhtran2005isme-art/GameLiveTikTok/commit/09e73da60b66fd342883ee3dcbb0b7efcfcb09ad) — Node runtime and CI setup.
- [c049116](https://github.com/thanhtran2005isme-art/GameLiveTikTok/commit/c049116ace44458182f0795f2b67fd36e1141946) — README run instructions and status.
