# Project Documentation

This folder is the project's working memory: product direction, current status, history, decisions and handoff.

## Start here
When opening the repository or continuing after a context switch:
1. [NEXT_STEPS.md](NEXT_STEPS.md) — **read first**; says what to do next.
2. [PROJECT_STATUS.md](PROJECT_STATUS.md) — current implementation and verification status.
3. [DEVELOPMENT_LOG.md](DEVELOPMENT_LOG.md) — chronological work sessions.
4. [CHANGELOG.md](CHANGELOG.md) — notable changes by date/commit.
5. [DECISIONS.md](DECISIONS.md) — decisions not to reverse silently.
6. [ARCHITECTURE.md](ARCHITECTURE.md) — code boundaries and data flow.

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
└── templates/
    └── SESSION_LOG_TEMPLATE.md
~~~

## What belongs where?
| File | Update when |
|---|---|
| NEXT_STEPS | At the end of each work session |
| PROJECT_STATUS | Feature, test or environment status changes |
| ROADMAP | MVP scope or milestone order changes |
| CHANGELOG | A meaningful change has been committed |
| DEVELOPMENT_LOG | Every development session |
| DECISIONS | A product/technical decision is made or reversed |
| ARCHITECTURE | Module boundaries or data flow change |
| GAME_DESIGN | Boss rules, player roles or match loop change |
| UI_LAYOUT | Game or Dashboard layout/capture changes |
| TIKTOK_INTEGRATION | Connector or event mapping changes |
| MVP-1 | MVP 1 scope or verification changes |

## Avoid conflicting documentation
- PROJECT_STATUS is the source of truth for what exists now.
- NEXT_STEPS is the source of truth for what should happen next.
- CHANGELOG and DEVELOPMENT_LOG are history; append entries instead of rewriting old work.
- Root README introduces the product and links to docs.
- Use dates in YYYY-MM-DD format and Asia/Ho_Chi_Minh when time is needed.
- Link completed work to commits or CI evidence.
