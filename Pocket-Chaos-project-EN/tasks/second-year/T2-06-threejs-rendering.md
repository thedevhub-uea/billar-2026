# T2-06 · Three.js rendering: table and balls

| Field | Value |
|---|---|
| Level | Second year |
| Milestone | H2 |
| Size | L |
| Depends on | T2-02 (uses fixtures; doesn't need finished physics) |
| Blocks | T2-07, T2-08, T2-09, T2-20 |
| Mentor for | T1-04, T1-05, T1-12 |
| Requirements | FR-02, FR-05, NFR-03 |
| Assigned to | |
| Reviewer | |

## Goal
Draw the table and balls from a `PhysicsState`, in the style of the [art direction](../../../Pocket-Chaos-docs/pocket-chaos-docs/docs/07-direccion-artistica.md) (in Spanish).

## Deliverables
- `render/scene.ts`: a single scene, renderer, tone mapping, PMREM environment and lights with soft shadows.
- Table built **from `TableGeometry`**: cloth, cushions, wood and pockets. What you see must match what collides.
- Balls as PBR spheres with textures from T1-05 (use a placeholder meanwhile). Visual rotation derived from velocity (physics has no orientation).
- `render.sync(state, alpha)` to interpolate between ticks.
- Visible cue in `aiming`, with a strike animation.
- Quality setting (shadows, antialiasing, pixel ratio) with two levels: high and low.

## Acceptance criteria
- [ ] Loading a fixture shows an identical table in the top-down and perspective views.
- [ ] Runs at 60 FPS with 16 balls on the reference machine (high quality).
- [ ] The collider debug overlay matches the mesh.
