# T2-07 · 2D/3D cameras and transition

| Field | Value |
|---|---|
| Level | Second year |
| Milestone | H2 |
| Size | M |
| Depends on | T2-06 |
| Requirements | FR-02, US-03, FR-17 |
| Assigned to | |
| Reviewer | |

## Deliverables
- Orthographic top-down camera (2D) and orbital perspective camera (3D) that follows the aiming direction.
- Switch with a key (`V`) and a button, with a smooth transition of 0.4 s or less, without touching the state.
- **Cinematic** camera for combos: a close-up on the predicted pocket. T2-13 triggers it via the `slowmo` event.
- "Always keep 2D view" option, with no cinematic camera (accessibility).
- Handles any window size (resize).

## Acceptance criteria
- [ ] Switching view during `playback` doesn't alter the simulation.
- [ ] In 2D the whole table is visible at 16:9 and 4:3.
- [ ] The cinematic camera never loses sight of the ball that drops.
