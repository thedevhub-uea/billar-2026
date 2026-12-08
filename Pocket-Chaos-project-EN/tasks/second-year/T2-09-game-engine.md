# T2-09 · Game engine: states and loop

| Field | Value |
|---|---|
| Level | Second year |
| Milestone | H2 |
| Size | M |
| Depends on | T2-03, T2-06 |
| Blocks | T2-13, T2-14 |
| Mentor for | T1-01, T1-02, T1-10 |
| Requirements | FR-03, NFR-02 |
| Assigned to | |
| Reviewer | |

## Goal
Orchestrate the game: the state machine from [docs/05 §5](../../docs/05-architecture-and-contracts.md), the loop with an accumulator, and the wiring between physics, rendering, UI and the bus.

## Deliverables
- `engine/stateMachine.ts` with explicit, tested transitions (a transition table or XState is recommended).
- `engine/loop.ts`: `requestAnimationFrame`, time accumulator, `timeScale` (for slow motion) and pausing when the tab is hidden.
- Shot flow: `simulating` calls `simulateShot` on a copy, and `playback` replays the states tick by tick and emits each event at its tick.
- React ↔ engine bridge: a store (Zustand or similar) with the HUD data, read-only for the UI.
- Minimal game: "free practice", where you shoot with no rules.

## Acceptance criteria
- [ ] H2 is playable: you shoot in 2D/3D and the balls move and drop.
- [ ] Invalid transitions throw in development and are logged in production.
- [ ] With `timeScale = 0.25` playback is slower and the final state is identical.
