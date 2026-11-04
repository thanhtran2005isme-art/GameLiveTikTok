# Project Status

**Updated:** 2026-11-04  
**Branch:** main  
**Phase:** MVP 1 — Local Simulation  
**Repository:** https://github.com/thanhtran2005isme-art/GameLiveTikTok

## Summary
Boss Battle LIVE is a browser game running on the streamer's PC. It is designed to receive TikTok LIVE interactions in a later milestone and be captured through TikTok LIVE Studio. Viewers watch on phones and participate using comments, likes and gifts.

Current priority is to validate the local game loop and harden rules before adding a backend or TikTok connector.

## Component status
| Component | Status | Notes |
|---|---|---|
| React + Vite + TypeScript | Implemented | Frontend scaffold |
| Phaser 3 | Implemented | Embedded in React |
| Dashboard / | Implemented | Demo controls |
| Game Display /game | Implemented | Separate 16:9 capture surface |
| Boss Arena | Implemented (demo) | Phaser Graphics placeholders |
| Player avatars | Implemented (demo) | Up to 12 displayed |
| JOIN / ATTACK / HEAL / DEFEND / GIFT | Implemented (simulation) | Not real TikTok events |
| Boss/team HP, shield, energy, timer | Implemented (demo) | Frontend state |
| Feed and leaderboard | Implemented (demo) | In-memory only |
| Dashboard ↔ Game Display | Implemented | BroadcastChannel, same browser/origin |
| GitHub Actions build | Verified | Typecheck and build passed |
| TikTok LIVE connector | Not started | No real LIVE connection |
| Node.js backend | Not started | No server |
| Socket.IO | Not started | No backend realtime |
| Persistent storage | Not started | Reload resets state |
| Boss AI / individual player HP | Not started | Gameplay work |
| Game-rule unit tests | Not started | Not yet added |
| Windows manual test | Not verified | Needs user confirmation |
| TikTok LIVE Studio capture | Not verified | Needs manual test |

## Verified tests
| Test | Result | Evidence |
|---|---|---|
| Dependency install | Passed | [GitHub Actions run 41762944990](https://github.com/thanhtran2005isme-art/GameLiveTikTok/actions/runs/41762944990) |
| npm run typecheck | Passed | Same CI run |
| npm run build | Passed | Same CI run |
| Run on user's Windows PC | Not verified | Manual confirmation required |
| Dashboard/Game Display in browser | Not manually verified | Test locally |
| TikTok LIVE Studio capture | Not manually verified | Test on streamer PC |
| Real TikTok LIVE events | Not implemented | No connector |

## Current technology
Implemented: React, TypeScript, Vite, Phaser 3 and BroadcastChannel.  
Planned, not yet in runtime: Node.js backend, Socket.IO, TikTok event adapter and persistent database.

## Limitations
1. Match state lives in Dashboard React state; reload loses it.
2. BroadcastChannel is not a backend and does not work across different computers.
3. Dashboard is local and has no authentication.
4. Combat is a demo ruleset; no Boss AI or individual player HP.
5. GIFT is a fake simulation action, not a TikTok gift.
6. Art assets are placeholders.
7. No manual test has been confirmed on the user's PC.

## MVP checklist
- [x] MVP 1 code scaffold, Dashboard, Game Display and Simulation Mode.
- [ ] User verifies the app locally on Windows.
- [ ] User verifies capture in TikTok LIVE Studio.
- [ ] MVP 2 authoritative backend and realtime event pipeline.
- [ ] MVP 3 TikTok LIVE connector.
- [ ] MVP 4 full gameplay, animation and gift mapping.
- [ ] MVP 5 operational hardening and statistics.

When status changes, include the changed component, commit, test result and remaining work.
