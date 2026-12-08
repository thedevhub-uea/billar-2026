# Pocket Chaos · Project introduction

> **Break. Combo. Chaos.** An arcade web pool game with roguelike progression, made by the Programming Club (The Dev Hub).

## 1. Context

Pocket Chaos is a browser pool game. It takes the physics of realistic pool and adds what makes a roguelike like Balatro addictive: every shot can chain combos, multipliers and abilities, and every playthrough (a *run*) is different.

The core design idea: **the shot must feel good and the reward must feel exaggerated**. Pool brings precision; the "chaos" brings spectacle (sound, slow motion, confetti and growing numbers).

The game has two modes:

| Mode | What it is | Opponent |
|---|---|---|
| **Chaos Run** (main) | 20-round roguelike. Each round has a points target and limited shots. Between rounds there are a shop, cards and amulets. | Single-player against the target. Rounds 10 and 20 are a duel against a CPU boss. |
| **Duel** | Turn-based pool against the CPU, with simplified traditional rules. | CPU with 3 levels. |

The full rules are in [docs/04-rules-and-design.md](docs/04-rules-and-design.md).

## 2. Project goals

1. A **fun, finished** game, rather than a huge, half-done one.
2. Everything must run **locally and for free**, with no paid services.
3. Learn to work like a real team: issues, branches, PRs, reviews, tests and CI.
4. First-year students learn from second-year students through mentored tasks.

## 3. Team and organisation

- **16 members**: 10 second-year and 6 first-year university students.
- Tasks are in [`tasks/`](tasks/README.md), split into `second-year/` (complex, technical core) and `first-year/` (well-scoped, with an assigned second-year mentor).
- Everyone **chooses** their tasks. Nobody has a fixed role. When you finish a task, you pick another.
- Every first-year task has a **second-year mentor** who answers questions and reviews the PR.

## 4. Tools

### Required (all free)
| Tool | Suggested version | Use |
|---|---|---|
| Git + GitHub | — | Version control, issues, PRs, CI |
| Node.js | 20 LTS or later | Frontend and tooling |
| pnpm (or npm) | 9+ | Package manager with lockfile |
| VS Code (recommended) | — | Editor; ESLint and Prettier extensions |
| Modern browser | Chrome / Firefox / Edge | Testing and devtools |

### Project stack
| Layer | Technology |
|---|---|
| Language | TypeScript (strict mode) |
| Build | Vite |
| UI (menus, HUD, shop) | React |
| 2D/3D rendering | Three.js (a single scene with a top-down camera and a perspective camera) |
| Audio | Web Audio API |
| CPU / prediction | Web Workers |
| Local saving | IndexedDB (Dexie) + localStorage for preferences |
| Tests | Vitest (unit), Playwright (E2E) |
| Backend (from H7) | Python 3.12, Django + Django REST Framework, PostgreSQL (SQLite in development) |
| Deployment | Nginx + Gunicorn on the club server |

### Use of AI
- **Allowed and recommended** for learning, drafting, tests and documentation.
- **Golden rule:** never push code you can't explain in the review. The reviewer may ask you to.
- Never paste keys, passwords or personal data into an AI.
- AI image generation is reserved for members who already have paid ChatGPT or Gemini. Nobody is required to pay.

## 5. Getting started

1. Have a GitHub account and access to the club repository.
2. Install Node 20+, pnpm and Git. Check with `node -v`, `pnpm -v` and `git --version`.
3. Clone the repository, run `pnpm install` and then `pnpm dev`. Task T2-01 will set the final commands.
4. Read, in this order:
   1. This introduction.
   2. [docs/04-rules-and-design.md](docs/04-rules-and-design.md): how the game is played.
   3. [tasks/README.md](tasks/README.md): how tasks are taken and delivered.
   4. Your task and the documents it links to.

## 6. Documentation map

| Document | Content |
|---|---|
| [docs/01-functional-requirements.md](docs/01-functional-requirements.md) | FRs with priority and acceptance criterion |
| [docs/02-non-functional-requirements.md](docs/02-non-functional-requirements.md) | NFRs: performance, security, accessibility… |
| [docs/03-user-stories.md](docs/03-user-stories.md) | User stories grouped by epic |
| [docs/04-rules-and-design.md](docs/04-rules-and-design.md) | Rules, scoring, economy and catalogue (recommended version) |
| [docs/05-architecture-and-contracts.md](docs/05-architecture-and-contracts.md) | Modules, TypeScript contracts and events |
| [docs/06-decisions.md](docs/06-decisions.md) | Decisions taken and pending validation |
| [docs/07-glossary.md](docs/07-glossary.md) | Shared vocabulary |

## 7. Milestones

| Milestone | Playable result |
|---|---|
| H0 | Repo, CI, contracts and visual identity |
| H1 | Tested physics: balls collide and get potted |
| H2 | You can shoot in 2D and 3D with guides |
| H3 | Full duel against the CPU |
| H4 | Scoring, combos, slow motion, sound and confetti |
| H5 | Vertical run: rounds, shop, special balls, cards and amulets |
| H6 | Bosses, classic table and balancing |
| H7 | Local saving, accounts and sync |
| H8 | Polish, accessibility, performance and deployment to the club server |

**Team rule:** don't start a new milestone without having played the previous one.
