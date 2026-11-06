# Game Design — Boss Battle LIVE

## Core concept

TikTok viewers join a cooperative Boss fight. Comments will become short commands; likes and gifts may trigger configured effects after the TikTok adapter is implemented. The current build uses a SimulationAdapter so the game can be developed and tested without TikTok.

## Match loop

LOBBY → BATTLE → VICTORY or DEFEAT → NEXT ROUND.

- Lobby: accept JOIN and show command guide.
- Battle: accept valid actions; Boss attacks automatically.
- Victory: Boss HP reaches zero.
- Defeat: timer expires or every joined player is defeated.
- Next round: reset Boss and revive the current roster.

A dedicated RESULT screen and reward/progression system are still planned.

## Current player roles and stats

Every joined player has 100 HP, an individual shield, damage/healing/support totals and per-action cooldowns.

| Role | Attack damage | HEAL | DEFEND |
|---|---:|---:|---:|
| Warrior | 260 | 12 HP | +15 shield |
| Healer | 150 | 28 HP | +15 shield |
| Guardian | 190 | 12 HP | +30 shield |

Roles are auto-balanced when players JOIN. A manual role-selection command is not implemented.

## Current commands

| Command/action | Meaning |
|---|---|
| PLAYER / P / JOIN | Join the Player faction and create a fighter (uses the current Zoro model) |
| BOSS / B | Join the Boss supporter faction; does not create a fighter |
| ATTACK | Player fighter damages Boss |
| SKILL | Player fighter uses its role skill |
| HEAL | Restore the most injured living Player teammate |
| DEFEND | Add personal shield |
| GIFT | Simulation only: add 20 Energy to the sender's chosen faction |

Player actions ATTACK, SKILL, HEAL and DEFEND require an active battle, a JOINed living Player fighter and an available cooldown. Boss supporters cannot issue Player combat actions.

Current cooldowns:
- ATTACK: 1.2 seconds.
- HEAL: 4.5 seconds.
- DEFEND: 4 seconds.

A global server rate limit applies across incoming commands. This is a first-pass anti-spam measure and needs load testing.

## Boss Azrael

- Starting HP: 25,000.
- Match duration: 180 seconds.
- Regular attack every 5 seconds.
- Regular attack selects one living player and deals 22 damage before shield absorption.
- Every third Boss attack triggers Hắc Ám Nova, dealing 15 damage before shield absorption to every living player.
- If every player reaches 0 HP, the party loses.
- If timer expires before Boss is defeated, the party loses.
- If Boss HP reaches 0, party wins.

Boss values are MVP balance values, not final tuning.

## Match lifecycle

- Start is allowed from LOBBY and requires at least one joined player.
- JOIN is allowed in LOBBY and during BATTLE.
- VICTORY / DEFEAT stop combat actions.
- Reset increments the round, restores Boss HP, revives roster, clears combat stats/shields/cooldowns and returns to LOBBY.

## Two factions and gift Energy

- Every viewer chooses one faction per round: `PLAYER` / `P` / `JOIN`, or `BOSS` / `B`.
- A faction choice is locked for the round. A viewer cannot switch sides after joining.
- Player members become actual fighters with HP, role, cooldowns and automatic combat. Boss members are supporters only and do not create fighter records.
- Every simulated `GIFT` adds 20 Energy to the sender's chosen faction and 20 contribution points to that viewer. Real gift values/streaks are not connected yet.
- At 100 Player Energy, the Player side triggers TEAM ULTIMATE for up to 2,500 Boss damage; the meter resets to zero.
- At 100 Boss Energy, the Boss side triggers Hắc Ám Nova for 35 raw damage to every living Player fighter before individual shield absorption; the meter resets to zero.
- Faction members and their contribution rankings are tracked separately from Player combat fighters.
- On round reset, the Player fighter roster is retained and contributions/Energy are reset. Boss-only supporters must choose BOSS again in the next round.

## Visible avatars

- Backend tracks every Player fighter and every faction supporter; viewer count is not fighter count.
- The Game Display renders up to 6 Player fighters using the same Zoro Spine model and separate animation state per fighter.
- All Player fighters remain in the server snapshot and combat calculations; fighters beyond the six visible slots still contribute to the battle and leaderboard.
- The `characterId` field and `characterModels.ts` registry are the extension point for adding future character models without changing combat rules.

## Planned

- More Bosses/phases and skills.
- Individual class abilities and progression.
- Dedicated result screen and session statistics.
- Production sprites/animations and effects.
- Configurable command and gift mapping after TikTok integration.


## Zoro character asset — first integration

The existing Hero 69 export is a Spine 3.8.75 skeletal character, not a grid sprite sheet. The first implementation uses it as the team's representative character in the arena while other viewer slots and the Boss continue to use lightweight placeholders.

Available animations: beat, damage, dead, idling, rise, run, skill1, skill2, skill3, skill4, skill5, standby, swipe and win. Initial game-event mapping is documented in `ARCHITECTURE.md` and should be tuned after visual testing.

The character is decorative feedback only in this iteration. Damage, HP, cooldowns, command validation and match outcomes remain server-authoritative in GameEngine.


## Temporary shared character model

Every new Player fighter currently receives `characterId: 'zoro'`. Up to six fighters are rendered through independent Spine 3.8 player instances, all loading the same Hero 69 JSON, atlas and four texture pages. Each visible instance plays its own idle/attack/skill/damage/death animation from the server snapshot. Boss supporters do not receive character models. Add future models by registering a new `CharacterModelId` and mapping its animation names in `src/game/characterModels.ts`; do not branch game rules by model.
