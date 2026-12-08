# T2-03 · Physics: integrator and ball model

| Field | Value |
|---|---|
| Level | Second year (high difficulty) |
| Milestone | H1 |
| Size | L |
| Depends on | T2-02 |
| Blocks | T2-04, T2-05, T2-09 |
| Requirements | FR-03, NFR-02, US-02, US-06 |
| Assigned to | |
| Reviewer | |

## Context
Physics is the heart of the game. If the shot doesn't feel good, nothing else matters. This module is **pure TS**: no DOM, no Three.js.

## Goal
Simulate ball motion on the table plane with a fixed timestep, including sliding → rolling, draw, follow and side spin.

## Deliverables
- `physics/step.ts`: `step(state, dt) → state` with a fixed 1/120 s step and adaptive sub-steps (max displacement of 0.1R per sub-step, minimum 4).
- `v`, `r` and `sw` ball model (see the technical study §3.2): sliding friction (reduces the v−r difference), rolling friction, `sw` decay and a stop threshold.
- `applyShot(state, ShotInput)`: initial velocity and spin from power and contact point.
- `simulateShot(state, input, maxTicks) → ShotResult`: simulates until everything stops and returns the events.
- Parameters in `physics/params.ts`, with documented starting values (SI units).
- A minimal **debug viewer** (2D canvas) to see the simulation without Three.js.

## Acceptance criteria
- [ ] A ball shot on its own slides, then rolls and stops at a believable distance (about 2–4 table lengths at full power; calibrate).
- [ ] With draw, the cue ball comes back after a head-on hit (together with T2-04).
- [ ] No NaN or infinite velocities in 10,000 random shots (property test).
- [ ] `simulateShot` is pure: it doesn't modify the input state.

## Resources
- Technical study: `Pocket-Chaos-docs/.../research/01-billar-3d-web-tecnicas.md` (in Spanish).
- Pool physics: search for "billiard ball sliding rolling friction model".

## AI tips
Ask AI for the derivation of the equations and check it against a hand-worked case. **Write the tests yourself before asking for the code.**
