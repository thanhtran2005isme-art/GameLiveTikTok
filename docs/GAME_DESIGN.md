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
| JOIN | Add one player profile to the current match |
| ATTACK | Damage Boss |
| HEAL | Restore the most injured living teammate |
| DEFEND | Add personal shield |
| GIFT | Simulation only: add 20 team energy, no player is auto-created |

Player actions ATTACK, HEAL and DEFEND require an active battle, a JOINed living player and an available cooldown.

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

## Visible avatars

- Backend tracks all joined players (up to the current server limit).
- Renderer displays up to 12 representative avatars.
- All joined players remain in the snapshot and are included in combat/leaderboard data.
- Viewer count is not player count; only JOIN creates a combat profile.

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
