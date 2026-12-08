# T2-02 · Shared contracts and event bus

| Field | Value |
|---|---|
| Level | Second year |
| Milestone | H0 |
| Size | S |
| Depends on | T2-01 |
| Blocks | T2-03, T2-06, T2-12, T2-18 and almost everything |
| Requirements | NFR-05, NFR-07 |
| Assigned to | |
| Reviewer | 2 reviewers (one from physics and one from render or UI) |

## Context
16 people will code in parallel. The contracts (types and events) are the "common language". If they change without warning, everything breaks.

## Goal
Implement the types from [docs/05 §3](../../docs/05-architecture-and-contracts.md) and a typed event bus in `packages/shared`.

## Deliverables
- Types `BallState`, `PhysicsState`, `TableGeometry`, `ShotInput`, `PhysicsEvent`, `ShotResult`, `RuleResult`, `ScoreBreakdown`, `RunState` and `SaveEnvelope`, with JSDoc comments (units included).
- Table constants: dimensions, ball radius and coordinates of the 6 pockets. Function `createRack('american' | 'nine', seed)`.
- Typed `EventBus` (`on`, `off`, `emit`) with the event map from [docs/05 §4](../../docs/05-architecture-and-contracts.md).
- Seeded RNG (for example, mulberry32 or sfc32) in `shared/rng.ts`, with tests.
- JSON **fixtures**: 5 sample table states and 3 simulated `ShotResult`s, so UI and rendering can work without physics.
- Contracts `CHANGELOG` and a `CONTRACT_VERSION`.

## Acceptance criteria
- [ ] No `any` in the typings.
- [ ] The same seed gives the same RNG sequence (test).
- [ ] `createRack` places 15 or 9 balls without overlap (test).
- [ ] A 10-minute presentation to the team explaining the contracts.

## Rule after delivery
Any change to `packages/shared` needs 2 reviews and a notice in the club channel.
