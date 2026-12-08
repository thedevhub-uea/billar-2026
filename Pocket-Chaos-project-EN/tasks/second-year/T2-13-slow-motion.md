# T2-13 · Prediction and slow motion

| Field | Value |
|---|---|
| Level | Second year |
| Milestone | H4 |
| Size | M |
| Depends on | T2-09, T2-12, T2-07 |
| Mentor for | T1-03, T1-04 |
| Requirements | FR-17, US-11, FR-30 |
| Assigned to | |
| Reviewer | |

## Goal
Since the shot is already simulated before it's shown (`simulating`), we know **when** the balls will drop. Slow motion is scheduled to start just before.

## Deliverables
- `effects/slowmoPlanner.ts`: given the event timeline and the provisional `ScoreBreakdown`, returns windows `{ fromTick, toTick, factor, reason }` according to the table in [docs/04 §6](../../docs/04-rules-and-design.md), with priority Chaos Clear > combo > last ball.
- Smooth in and out (ease curve), with a maximum of 1.5 s of real time per window.
- `slowmo` events emitted for the cinematic camera (T2-07), audio (T1-03) and particles (T1-04).
- Optional hit-stop (40–80 ms) on the drop, without touching physics.
- Respects settings (off or reduced) and `prefers-reduced-motion`.

## Acceptance criteria
- [ ] Double → 0.5× and triple → 0.3×, starting before the first drop.
- [ ] The final state is identical with slow motion on and off (test).
- [ ] The score isn't calculated twice: it's calculated in `evaluating`, and the prediction is only used for planning.
