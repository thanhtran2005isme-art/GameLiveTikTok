# MVP 2.6 — Symmetric Player vs Boss PvP

Date: 2026-11-09. Merged into `main` via [PR #1](https://github.com/thanhtran2005isme-art/GameLiveTikTok/pull/1). Merge commit: `cb0cb0083480945e96198eb1a1d8b0100b0ed43c`.

## Core gameplay

- Both PLAYER/P/JOIN and BOSS/B spawn one real Zoro character with 100 max HP.
- Members choose one faction per round and cannot switch. Roles (Warrior, Guardian, Healer) are assigned independently within each faction.
- Each character has its own HP, shield, damage/healing totals, cooldowns and scheduled auto-attack/skill. A round requires at least one fighter from each faction.
- Attack and skill target opposing-team characters only. Heal targets own-team characters only. Defend grants own shield. A fighter at zero HP cannot act.
- Role stats are deliberately identical for both factions:

| Stat | Warrior | Guardian | Healer |
|---|---:|---:|---:|
| HP | 100 | 100 | 100 |
| Normal attack damage | 16 | 13 | 10 |
| Skill damage | 30 | 24 | 20 |
| Auto-attack period | 2.7 seconds | 3.0 seconds | 3.2 seconds |
| HEAL (manual) | 12 | 12 | 28 |
| DEFEND (manual) | 15 | 30 | 15 |

- ATTACK cooldown: 1.2 seconds; SKILL: 8 seconds; HEAL: 4.5 seconds; DEFEND: 4 seconds. Max shield: 60. First automatic skill starts around 5.5 seconds after battle start.
- Every simulated GIFT adds +20 Energy to the sender's selected team. At 100 Energy either team's Ultimate deals 24 raw damage to every living opponent, after individual shield absorption.
- Timed auto-combat plans due moves before applying damage to allow both factions to act on the same tick; maximum 16 due moves per tick.
- Victory: remove all opposing fighters. At 180-second timeout, compare aggregate HP percentages. Exact tie produces DRAW. Reset revives and retains both rosters with clean stats.
- GameSnapshot bossHp/bossMaxHp now mean the Boss faction's total current/maximum fighter HP (not an NPC HP pool). teamHp and bossTeamHp are HP percentages; bossName is retained as legacy metadata only.

## Rendering and integration

- Dashboard remains at root; Game Display remains at /game with 16:9 presentation.
- Up to six individual Spine Zoro instances from PLAYER and six from BOSS appear simultaneously. Each visual character has its own nickname, role and HP.
- Shared character model registry remains the extension point for future skins. No modification of the bundled Hero 69 skeleton or textures.
- combatEvents now contain attacking faction and targetId; factionEffects contain the originating faction.
- Simulation Mode automatically joins alternating virtual Player and Boss fighters among 3/6/9/12 viewers. Manual comment examples: PLAYER/P, BOSS/B, A, S, H, D, GIFT.
- TikTokAdapter source and isolated tests are retained from MVP 3, but runtime wiring is disabled by owner decision. SimulationAdapter is the only active input adapter. Do not connect TikTok or install the optional connector until a new explicit request. Keep the local server loopback-only until authentication is implemented.

## Acceptance checklist

1. Run npm test; npm run typecheck; npm run build. Latest main CI run [42582085484](https://github.com/thanhtran2005isme-art/GameLiveTikTok/actions/runs/42582085484) reports 41/41 pass, typecheck pass and build pass.
2. Manually exercise 1v1, 3v3 and 6v6 via Dashboard and compare full server snapshots in both browser windows.
3. Confirm same-role HP/damage/heal/shield across factions and locked faction behavior.
4. Trigger each faction Ultimate; inspect Energy reset, damage and effects.
5. Verify battle ending by Player win, Boss win, DRAW and time expiry; then reset.
6. Test 12 simultaneous Zoro Spine WebGL instances and the /zoro-test gallery in Chrome/Edge; check GPU/FPS, unloaded textures, character overlap and correct animation.
7. Capture /game in TikTok LIVE Studio. Confirm no Dashboard controls, cropping or tiny unreadable labels, especially in mobile preview.
8. Reconnect windows mid-match and check snapshot synchronization and no duplicate animations.

## Known limitations

- Automated tests and build passing do not certify Spine visual correctness or GPU stability.
- No persistent match history or admin authentication, loopback-only server.
- TikTokAdapter source exists but is not wired into runtime; no real TikTok comment/like/gift session is planned in the current Simulation-only phase.
- Current role balance values are provisional. Validate actual PvP pacing before public rollout.

## Clarification: PvP, not a world Boss raid

Player/green and Boss/red are two equal factions of Zoro fighters. The Boss is a faction/team identity, not a giant NPC with a privileged health pool. Each faction's fighters attack the opposite side and support their own side. Both teams have equal mechanics; the difference is visual identity and team outcome.
## P0 automated regression addition — 2026-11-09

The Socket.IO integration suite now exercises 1v1, 3v3, 6v6 and 8v8 rosters, full authoritative snapshots for freshly connected displays, and state consistency following reset. These assertions supplement existing PvP combat/faction/layout tests; they do **not** validate visible Spine animation, WebGL performance, responsive layout or LIVE Studio capture. All original manual acceptance gates remain open.

**Automated verification of this addition:** [main CI run 42582085484](https://github.com/thanhtran2005isme-art/GameLiveTikTok/actions/runs/42582085484) passed 41/41 tests, TypeScript typecheck and production build. This is not visual/streaming acceptance.
