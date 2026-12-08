# T2-04 · Physics: collisions, cushions and pockets

| Field | Value |
|---|---|
| Level | Second year (high difficulty) |
| Milestone | H1 |
| Size | L |
| Depends on | T2-03 (can start in parallel with a simple integrator) |
| Blocks | T2-08, T2-10, T2-11, T2-12 |
| Requirements | US-06, US-07, FR-31 |
| Assigned to | |
| Reviewer | Owner of T2-03 |

## Goal
Ball–ball and ball–cushion collisions with no tunnelling, believable pockets, and generation of the matching `PhysicsEvent`s.

## Deliverables
- Ball–ball collision: impulse with restitution (0.95), approximate spin transfer and overlap separation.
- Cushions as polylines with rounded ends (fillets). Collision against the closest point on the segment, with 0.78 restitution and side spin on the rebound.
- Pockets as circles. A ball drops when its centre is inside the capture radius. A safety net catches balls that cross the rail line.
- `pocket_rattle` event when a ball hits the jaws (the pocket fillet) and doesn't drop.
- `ball_collision`, `cushion_hit` (including which ball and speed) and `ball_potted` events, with no duplicates for sustained contact.
- Table geometry built from `TableGeometry` (configurable).

## Acceptance criteria
- [ ] A full-power break, repeated 1,000 times with different seeds, never leaves a ball passing through anything.
- [ ] Head-on hit between equal balls: the cue ball almost stops and the object ball leaves at nearly the same speed.
- [ ] A ball touching 2 cushions generates exactly 2 `cushion_hit`s.
- [ ] There's one test per pocket: a ball aimed at the centre drops.

## Tips
Continuous detection (time of impact) is optional if the sub-steps are enough. Measure before adding complexity.
