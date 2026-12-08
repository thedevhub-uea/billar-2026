## 🎱 Pocket Chaos — Annual Project 2026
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
| 1 | 2nd | 🎱 Physics and table | [View task](tasks/group-1-physics.md) |
| 2 | 2nd | 🖼️ Graphics and cameras | [View task](tasks/group-2-graphics.md) |
| 3 | 2nd | 🤖 Rules, scoring and CPU | [View task](tasks/group-3-rules-cpu.md) |
| 4 | 2nd | ✨ Roguelike mode | [View task](tasks/group-4-roguelike.md) |
| 5 | 2nd | 🛠️ Infrastructure and saving | [View task](tasks/group-5-infrastructure.md) |
| 6 | 1st | 🧭 Interface and content | [View task](tasks/group-6-interface.md) |
| 7 | 1st | 🎨 Art, sound and effects | [View task](tasks/group-7-art-sound.md) |

How groups are formed: [tasks/README.md](tasks/README.md)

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
    │   ├── physics/        → Group 1
    │   ├── render/         → Group 2
    │   ├── cameras/        → Group 2
    │   ├── effects/        → Groups 2 and 7
    │   ├── input/          → Group 2
    │   ├── rules/          → Group 3
    │   ├── scoring/        → Group 3
    │   ├── ai/             → Group 3
    │   ├── run/            → Group 4
    │   ├── abilities/      → Group 4
    │   ├── ui/             → Group 6
    │   ├── audio/          → Group 7
    │   ├── engine/         → Group 5
    │   └── storage/        → Group 5
    ├── shared/             → Common types and events (everyone)
    ├── backend/            → Group 5
    ├── tests/
    ├── assets/             → Group 7
    ├── docs/
    └── README.md

## 🚀 Installation and Running

**Requirements:** Node.js 20 or later, pnpm and Git.

Install dependencies:

    pnpm install

Run the game:

    pnpm dev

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
