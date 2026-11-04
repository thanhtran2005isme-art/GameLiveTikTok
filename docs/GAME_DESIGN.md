# Game Design — Boss Battle LIVE

## Core concept
TikTok viewers join a cooperative Boss fight. Comments are short commands, likes contribute to shared progress and gifts may trigger configured effects/skills. The stream should be understandable within seconds: a large Boss, readable HP, visible player activity and clear action prompts.

## Match loop
LOBBY → BATTLE → VICTORY or DEFEAT → RESULT → NEXT ROUND.

- Lobby: accept JOIN and show command guide.
- Battle: accept valid actions; Boss should attack and use skills in later milestones.
- Victory: Boss HP reaches zero.
- Defeat: timer expires or party is defeated.
- Result: damage, healing, support and MVP summary.
- Next round: reset Boss/round while keeping session data according to the rules.

The prototype implements LOBBY, BATTLE, VICTORY and DEFEAT only. RESULT is planned.

## Player roles

| Role | Purpose | Main action |
|---|---|---|
| Warrior | Damage dealer | Attack |
| Healer | Support | Heal |
| Guardian | Tank/support | Defend |

Automatic role assignment in the demo is a placeholder. Decide later whether viewers choose roles by comment, receive a random role or are balanced automatically.

## Viewer commands

| Command | Meaning |
|---|---|
| JOIN | Join the raid |
| A / ATTACK | Attack Boss |
| H / HEAL | Heal the team |
| D / DEF | Defend the team |
| INFO | Show help |
| TOP | Show leaderboard |

Commands should be short for phone users. Add cooldowns, rate limits, case-insensitive parsing and stable platform user IDs.

## Boss design
A full Boss should have:
- HP and phases.
- Auto attacks.
- Skill warnings and cooldowns.
- Target selection.
- Phase changes/enrage.
- Match timer.
- Defeat/result configuration.

Current Boss Azrael is a placeholder drawn with Phaser Graphics. No AI, hitboxes or production sprite animations exist yet.

## Prototype values (not balanced)
- Boss HP: 25,000.
- Timer: 180 seconds.
- Warrior demo damage: 260.
- Guardian demo damage: 155.
- Healer demo damage: 125.
- Healer demo recovery: 18 team HP.
- Guardian demo shield: 20.
- GIFT demo damage: 1,500 while a battle is active.

These values only test UI/state flow. Never map demo GIFT damage directly to real TikTok gift price/value.

## Visible avatars
- Backend may track all joined users.
- Renderer shows a capped representative group.
- Remaining participants still count toward valid actions and leaderboard.
- Rotate visible avatars by recent activity/new joins/top contribution.
- Do not create a combat player merely because viewer count increases.

## Match result
Target summary:
- Boss defeated / timeout / party defeated.
- Top damage, healing and support.
- Number of joined players.
- Total damage and match duration.
- Next round information.

Do not implement betting or cash redemption mechanics.
