## 🎱 Pocket Chaos — Annual Project 2026
🌍 [Español](README.md) · **English** · 📚 [Docs](docs/) (files ending in `.en.md`) · 🧩 [Tasks](tareas/README.en.md)

## Playing and publishing

[Pocket Chaos guide](docs/ignite/programs/pocket-chaos-production-readiness/README.md) · [Release guide](docs/ignite/programs/pocket-chaos-production-readiness/DEPLOYMENT.md)

CPU and local hot-seat work without the match service. Online offers guests, gateway accounts, public and private rooms and quick play. Players open the website and choose a mode. Run `pnpm multiplayer:local` for local development and `pnpm build:release` for the separate website and service artifacts. Live service integration remains INTEGRATION_PENDING.

---
## 📋 Overview

The project consists of developing a complete video game from scratch for the browser. The game will be an **arcade pool game with roguelike progression**, taking _Balatro_ as a reference: every shot can chain combos and multipliers, and between rounds the player earns powers that change the game.

The game will have 2D and 3D views, a round-based mode with points targets, and a duel mode against the CPU.

The work is organised into **seven groups** that move forward in parallel and coordinate with each other: five groups of second-year students on the technical areas and two groups of first-year students on interface, content, art and sound.

## 🎯 Goal

Develop a functional, playable video game by the end of the year, with believable pool physics, a combo system, round-based progression with a shop and powers, a CPU-controlled opponent and an appealing interface with sound and effects.

## 👥 Work Groups

| Group | Year | Area | Task |
|-------|------|------|------|
| 1 | 2nd | 🎱 Physics and table | [View task](tareas/01-fisica.en.md) |
| 2 | 2nd | 🖼️ Graphics and cameras | [View task](tareas/02-graficos.en.md) |
| 3 | 2nd | 🤖 Rules, scoring and CPU | [View task](tareas/03-reglas-cpu.en.md) |
| 4 | 2nd | ✨ Roguelike mode | [View task](tareas/04-roguelike.en.md) |
| 5 | 2nd | 🛠️ Infrastructure and saving | [View task](tareas/05-infraestructura.en.md) |
| 6 | 1st | 🧭 Interface and content | [View task](tareas/06-interfaz.en.md) |
| 7 | 1st | 🎨 Art, sound and effects | [View task](tareas/07-arte-sonido.en.md) |

How groups are formed: [tasks/README.md](tareas/README.en.md)

## 🗺️ Roadmap

| Phase | Description | Status |
|-------|-------------|--------|
| 1 | Repository, working rules and visual identity | 📋 Todo |
| 2 | Ball, cushion and pocket physics | 📋 Todo |
| 3 | 2D and 3D table, aiming and shooting | 📋 Todo |
| 4 | Pool rules and games against the CPU | 📋 Todo |
| 5 | Scoring, combos, slow motion, sound and confetti | 📋 Todo |
| 6 | Rounds, shop, special balls, cards and amulets | 📋 Todo |
| 7 | Bosses and balancing | 📋 Todo |
| 8 | Game saving and accounts | 📋 Todo |
| 9 | Tutorial, accessibility, polish and release | 📋 Todo |

## 🗂️ Project Structure

    pocket-chaos/
    ├── src/
    │   ├── ignite/         → IGNITE: the physics and 3D graphics engine in use, self-contained and reusable
    │   ├── adapters/ignite/→ connects IGNITE to the game ports (the only place that knows both)
    │   ├── effects/        → Groups 2 and 7 · pending
    │   ├── rules/          → Group 3 · pending (mocks in engine/mocks today)
    │   ├── scoring/        → Group 3 · pending
    │   ├── ai/             → Group 3 · pending
    │   ├── run/            → Group 4 · pending
    │   ├── abilities/      → Group 4 · pending
    │   ├── ui/             → Group 6 · pending
    │   ├── audio/          → Group 7 · pending (IGNITE sound lives in ignite/audio.ts)
    │   ├── engine/         → Group 5
    │   ├── storage/        → Group 5
    │   ├── api/            → Group 5
    │   └── debug/          → temporary development panel
    ├── shared/             → Common types and events (everyone)
    ├── backend/            → Group 5
    ├── tests/
    ├── public/             → PWA icons and static files
    ├── docs/
    └── README.md

## 🚀 Installation and Running

**Requirements:** Node.js 20 or later, pnpm and Git.

Install dependencies:

    pnpm install

Run the game:

    node server.js

Open <http://localhost:5173> to go straight into Pocket Chaos or <http://localhost:5173/debug.html> for the development panel. You can also start the server with `pnpm dev`.

To deploy the frontend with Node, run `pnpm install --frozen-lockfile --prod=false` and `pnpm build` at build time. Keep `dist/` in the runtime environment, install the production dependencies, and start with `NODE_ENV=production node server.js`. The static server listens on `PORT` (5173 by default). The graphics demo runs in development. To serve the Django API as well, see the [deployment configuration](deploy/README.md).

The [portable distribution](docs/compiled-dist.md) supports root and nested paths. If server.js receives the full prefix, set PUBLIC_BASE_PATH at startup. Configure the API separately.

## 🧪 Running the Tests

    pnpm test

## 🕹️ Controls

| Key | Action |
|-----|--------|
| Mouse | Aim |
| Left click (hold and release) | Charge power and shoot |
| Right click | Choose spin on the ball |
| V | Switch 2D / 3D view |
| ESC | Pause the game |

## 🤝 Contribution Rules

**Code language:** all code, comments and console messages must be in English. Player-facing text will be in Spanish through the localisation system.

**Naming:** camelCase for variables and functions, PascalCase for classes and types, kebab-case for file names.

**Branches:** each group works on its own branches (`group-1/change-name`) and nothing goes into `main` without a review from someone in another group.

**Tests:** any new game-logic function must come with at least one test in tests/.

**Linting:** run `pnpm lint` before committing. Code with linting errors is not accepted.

**Coordination:** the common types and events in `shared/` are only changed after notifying every group.

**AI:** using AI tools to generate code is allowed, but the author must understand and be able to explain the code they push.

## ✅ Acceptance Criteria

- [ ] The game starts without errors with `pnpm dev`
- [ ] A full game can be played in both round mode and duel mode
- [ ] All main systems are implemented and connected
- [ ] The README is complete and up to date
- [ ] All tests pass

[Shared engine and sandbox](HANDOFF.md) · Run `pnpm dev` and open `/` or `/debug.html`.
