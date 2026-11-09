# Project Documentation

This folder is the project's working memory: product direction, current status, history, decisions and handoff instructions.

## MVP 2.6 active game contract

- [MVP-2.6.md](MVP-2.6.md) — symmetric Player/Boss combat, role stats and verification checklist. Earlier Boss-raid notes are historical.

## Start here
When opening the repository or continuing after a context switch:
1. [NEXT_STEPS.md](NEXT_STEPS.md) — **read first**; says what to do next.
2. [PROJECT_STATUS.md](PROJECT_STATUS.md) — current implementation and verification status.
3. [DEVELOPMENT_LOG.md](DEVELOPMENT_LOG.md) — chronological work sessions.
4. [CHANGELOG.md](CHANGELOG.md) — notable changes by date/commit.
5. [DECISIONS.md](DECISIONS.md) — accepted decisions.
6. [ARCHITECTURE.md](ARCHITECTURE.md) — code boundaries and data flow.
7. [MVP-2.md](MVP-2.md) — current backend/realtime implementation and test guide.

## Folder structure

~~~text
docs/
├── README.md
├── NEXT_STEPS.md
├── PROJECT_STATUS.md
├── ROADMAP.md
├── CHANGELOG.md
├── DEVELOPMENT_LOG.md
├── DECISIONS.md
├── ARCHITECTURE.md
├── GAME_DESIGN.md
├── UI_LAYOUT.md
├── TIKTOK_INTEGRATION.md
├── MVP-1.md
├── MVP-2.md
└── templates/
    └── SESSION_LOG_TEMPLATE.md
~~~

## What belongs where?

| File | Update when |
|---|---|
| NEXT_STEPS | At the end of every meaningful session |
| PROJECT_STATUS | Feature, test or environment status changes |
| ROADMAP | MVP scope or milestone order changes |
| CHANGELOG | A meaningful change has been committed |
| DEVELOPMENT_LOG | Every development session |
| DECISIONS | A product/technical decision is made or reversed |
| ARCHITECTURE | Module boundaries or data flow change |
| GAME_DESIGN | Boss rules, player roles or match loop change |
| UI_LAYOUT | Game/Dashboard layout or capture changes |
| TIKTOK_INTEGRATION | Connector or event mapping changes |
| MVP-1 / MVP-2 | The relevant milestone scope or verification changes |

## Avoid conflicting documentation
- PROJECT_STATUS is the source of truth for what exists now.
- NEXT_STEPS is the source of truth for what should happen next.
- CHANGELOG and DEVELOPMENT_LOG are historical; append new entries rather than rewriting old work.
- Root README introduces the product and links to docs.
- Use dates in YYYY-MM-DD format and Asia/Ho_Chi_Minh for local timestamps.
- Link completed work to commits or CI evidence.
