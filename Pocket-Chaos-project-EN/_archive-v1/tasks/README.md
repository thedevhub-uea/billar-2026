# Tasks · How they work

Each `.md` file is **one task to assign to one person** (or a pair, where stated). There are two folders:

| Folder | For | Characteristics |
|---|---|---|
| [`second-year/`](second-year/) | 10 second-year students | Technical core, high autonomy, heavy use of AI, own the contracts and review others' work |
| [`first-year/`](first-year/) | 6 first-year students | Well-scoped tasks with guided steps, an **assigned second-year mentor** and mock data so they don't depend on others finishing |

> A first-year student may take a second-year task if their mentor agrees. A second-year student may help on a first-year task, but not take it over.

## Workflow
1. **Choose:** write your name in the task's *Assigned to* field (via PR or at the meeting) and open a GitHub issue with the same ID.
2. **Branch:** `feature/T2-03-integrator` (ID and a short name).
3. **Work** in small PRs. Several PRs per task beat one giant one.
4. **PR:** include a description, a link to the task, screenshots or a GIF for anything visual, and tests. It needs **1 review** (2 if it touches `packages/shared`).
5. **Done** when the task's "You'll know it's right when…" section is met, CI is green and the documentation is updated.

**Sizes:** S ≈ 1 week · M ≈ 2 weeks · L ≈ 3–4 weeks (at club pace, about 4–6 h per week).

## Suggested split
With 10 second-year students and 22 tasks, each will do about 2–3 tasks over the project. With 6 first-year students and 12 tasks, about 2 each. **At the start (H0–H2), cover the critical path first:** T2-01 → T2-02 → T2-03 → T2-04 → T2-09.

## Task index

### Second year
| ID | Task | Milestone | Size | Depends on |
|---|---|---|---|---|
| [T2-01](second-year/T2-01-repository-ci.md) | 🏗️ Building the house the code will live in | H0 | S | — |
| [T2-02](second-year/T2-02-contracts.md) | 🤝 The team's common language | H0 | S | T2-01 |
| [T2-03](second-year/T2-03-physics-integrator.md) | ⚙️ Making balls move like real balls | H1 | L | T2-02 |
| [T2-04](second-year/T2-04-physics-collisions.md) | 💥 Collisions, cushions and pockets | H1 | L | T2-03 |
| [T2-05](second-year/T2-05-physics-tests-determinism.md) | 🔒 Protecting the physics from ourselves | H1 | M | T2-03 |
| [T2-06](second-year/T2-06-threejs-rendering.md) | 🖼️ Making the table look gorgeous | H2 | L | T2-02 |
| [T2-07](second-year/T2-07-cameras.md) | 🎥 Looking at the table from above or from behind the cue | H2 | M | T2-06 |
| [T2-08](second-year/T2-08-input-guides.md) | 🎯 Aim, charge and shoot | H2 | M | T2-04, T2-06 |
| [T2-09](second-year/T2-09-game-engine.md) | 🔁 The conductor of the orchestra | H2 | M | T2-03, T2-06 |
| [T2-10](second-year/T2-10-duel-rules.md) | 📜 The rules of good old pool | H3 | M | T2-04 |
| [T2-11](second-year/T2-11-cpu-worker.md) | 🤖 An opponent that thinks | H3 | L | T2-04, T2-10 |
| [T2-12](second-year/T2-12-scoring.md) | ✖️ The point-counting machine | H4 | M | T2-02, T2-04 |
| [T2-13](second-year/T2-13-slow-motion.md) | 🐢 Slow motion that gets there first | H4 | M | T2-09, T2-12 |
| [T2-14](second-year/T2-14-run-economy.md) | 🗺️ The 20-round journey | H5 | L | T2-12 |
| [T2-15](second-year/T2-15-abilities.md) | ✨ Magic balls, amulets and cards | H5 | L | T2-14, T1-06 |
| [T2-16](second-year/T2-16-bosses.md) | 👹 The bosses | H6 | M | T2-11, T2-15 |
| [T2-17](second-year/T2-17-local-save.md) | 💾 So nothing gets lost | H7 | M | T2-14 |
| [T2-18](second-year/T2-18-django-backend.md) | 🗄️ The club server | H7 | L | T2-02 |
| [T2-19](second-year/T2-19-sync.md) | 🔄 Your game on any computer | H7 | M | T2-17, T2-18 |
| [T2-20](second-year/T2-20-performance-pwa.md) | 🚀 Running smoothly on any computer | H8 | M | T2-06 |
| [T2-21](second-year/T2-21-deployment.md) | 🌍 Publishing the game on the club server | H8 | M | T2-18 |
| [T2-22](second-year/T2-22-balance-simulator.md) | ⚖️ Putting numbers on the fun | H5–H6 | M | T2-12, T2-14 |

### First year
| ID | Task | Milestone | Size | Suggested mentor (related second-year task) |
|---|---|---|---|---|
| [T1-01](first-year/T1-01-wireframes-hud.md) | 📊 What the player sees while playing | H0–H2 | M | T2-09 |
| [T1-02](first-year/T1-02-menus-settings.md) | 🏠 The front door of the game | H2 | M | T2-09 |
| [T1-03](first-year/T1-03-audio.md) | 🔊 Make the game sound great | H4 | M | T2-13 |
| [T1-04](first-year/T1-04-confetti-particles.md) | 🎉 Celebrate every ball the way it deserves | H4 | M | T2-06 |
| [T1-05](first-year/T1-05-ball-textures.md) | 🎱 Painting the balls with code | H2 | S | T2-06 |
| [T1-06](first-year/T1-06-data-catalogue.md) | 📖 The game's book of powers | H5 | S | T2-15 |
| [T1-07](first-year/T1-07-shop-cards-ui.md) | 🛒 The shop and choosing cards | H5 | M | T2-14 |
| [T1-08](first-year/T1-08-scoring-tests.md) | 🧮 Writing the scoring answer key | H4 | S | T2-12 |
| [T1-09](first-year/T1-09-result-screens.md) | 🏆 The moment you win (or lose with dignity) | H5 | S | T2-14 |
| [T1-10](first-year/T1-10-tutorial-manual.md) | 🧭 Teaching people to play without boring them | H8 | M | T2-09 |
| [T1-11](first-year/T1-11-accessibility.md) | ♿ So everyone can play | H8 | S | T2-20 |
| [T1-12](first-year/T1-12-visual-identity.md) | 🎨 The face of the game: logo, colours and icons | H0 | M | T2-06 |

## Critical dependencies
```mermaid
flowchart LR
  T201[T2-01 Repo] --> T202[T2-02 Contracts]
  T202 --> T203[T2-03 Integrator] --> T204[T2-04 Collisions]
  T202 --> T206[T2-06 Render] --> T207[T2-07 Cameras]
  T204 & T206 --> T208[T2-08 Input]
  T203 & T206 --> T209[T2-09 Engine]
  T204 --> T210[T2-10 Rules] --> T211[T2-11 CPU]
  T204 --> T212[T2-12 Scoring] --> T213[T2-13 Slow motion]
  T212 --> T214[T2-14 Run] --> T215[T2-15 Abilities] --> T216[T2-16 Bosses]
  T214 --> T217[T2-17 Saving] --> T219[T2-19 Sync]
  T202 --> T218[T2-18 Backend] --> T219
  T218 --> T221[T2-21 Deployment]
```

## Working without getting blocked
When a dependency isn't finished, work with **mocks**: sample physics states in JSON, invented `ScoreBreakdown`s or a simulated `RunState`. That's why the first-year UI tasks can start on day one.
