# MVP 2.6 — Symmetric Player vs Boss PvP

Date: 2026-11-09. Feature branch: feat/mvp2-6-symmetric-factions. Draft PR: https://github.com/thanhtran2005isme-art/GameLiveTikTok/pull/1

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
- The real TikTok LIVE adapter remains unimplemented, and the local server must never be exposed on LAN without authorization.

## Acceptance checklist

1. Run npm test; npm run typecheck; npm run build. CI run 42557750977 reports 22/22 pass, typecheck pass and build pass.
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
- No real TikTok comment/like/gift events, only Simulation Mode.
- Current role balance values are provisional. Validate actual PvP pacing before public rollout.

## Clarification: PvP, not a world Boss raid

Player/green and Boss/red are two teams of viewer-controlled Zoro fighters fighting each other. There is no independent Azrael NPC health bar, boss-attack cycle, or damage target. The internal value bossHp is the sum of the **red team's fighter HP**, not a raid Boss. BOSS/B is retained as a legacy team-selection command; both teams have identical underlying combat rules. Dashboard and the arena present both teams on equal footing.

## Frontend P0 — fighter visibility and state

- Individual overhead HP bars with numeric `hp/maxHp`, shield display, wounded/critical colors.
- Per-faction winner/dead/defeat visual state; dead fighters never switch to win due to a global match state.
- Shared arena slot positioning (`fighterLayout.ts`) for Zoro and Phaser popup targets; 1v1–6v6 layout varies in size.
- Spine rendering uses explicit host dimensions and stable Hero_69 viewport; visual tuning in Chrome/Edge and TikTok LIVE Studio still requires manual review.
- Headless tests added for HP state, winner animation priority and exact visible target position.

- Phaser damage popups and target flashes now resolve their exact `targetId` via the same `fighterLayout.ts` slots as Spine. Hidden fighters never cause a popup over another visible fighter. Shield-only hit events display block feedback.

### P1 realtime support visuals

- HEAL and DEFEND now emit server-authoritative per-target supportEvents (actual HP/shield gained), with sequence, source, target and faction.
- Phaser renders HEAL / Shield popups only at visible correct recipients; latest actions no longer show fake center-of-map healing or defense effects.
- Symmetric faction Ultimates show wave VFX on the opposing team, without fabricating individual damage when shields absorb a hit.
- Each Zoro uses FIFO sequence-based animation playback and the red faction is mirrored visually. Team rosters rotate across six slots every ten battle seconds when more than six living members exist.

### P1 Livestream HUD and score

- `/game` no longer duplicates the top HP/Energy bars in the footer; the footer now shows concise viewer commands and actual alive members per faction.
- Post-match displays win/draw team stats (remaining HP, alive/total, damage/healing), plus the highest-damage fighter. This is derived from the server snapshot, not fabricated stats.
- The rotating six-slot roster is announced in the live command strip when more than six fighters are alive on either team.

**FE P1 acceptance:** Verify 1v1, 3v3, 6v6, multiple hits in one snapshot, correct Heal/Shield recipient/amount, per-side ultimate waves, rotation with >6 fighters, Gift contributions in final results, reset and browser reconnect. Real TikTok API remains disconnected.

### P1 Visual polish — 2026-11-09

- Spine canvas is enlarged 1.5x (1.2x in compact 5–6 fighter lanes), scaled from the feet so ground contact and world-space target coordinates remain unchanged.
- Per-fighter name/HP/role HUD is moved from the top of the full slot to the character head area; compact HUD widths now fit narrow 6v6 lanes.
- Central X emblem and orbit rings are reduced substantially; the HTML VS label remains the primary center marker.
- Game display frame and caption are constrained by both viewport width and dynamic viewport height, centered, and prevented from causing horizontal page overflow.
- Visual acceptance still requires browser confirmation at 3v3 and 6v6 because this repository update is verified by CI, not a live Chrome screenshot.
