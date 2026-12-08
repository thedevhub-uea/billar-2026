# T2-12 · Scoring engine

| Field | Value |
|---|---|
| Level | Second year |
| Milestone | H4 |
| Size | M |
| Depends on | T2-02 (events), T2-04 |
| Blocks | T2-13, T2-14, T2-22 |
| Mentor for | T1-08 (who writes the test cases) |
| Requirements | FR-06, FR-07, FR-08, FR-09, FR-28, US-08, US-09, US-10 |
| Assigned to | |
| Reviewer | |

## Goal
`score(events, runState, modifiers) → { breakdown: ScoreBreakdown, newStreak }`, exactly as in [docs/04 §3.3](../../docs/04-rules-and-design.md).

## Deliverables
- Cushion count per object ball, capped at 4, only if the ball drops.
- Order streak (+0.2, the starting ball adds nothing, persists across shots, a foul breaks it), with ties broken by tick and then by number.
- ×N simultaneous multiplier.
- Chaos Clear (all remaining, at least 3, ×3).
- Modifier stack with a **fixed order** (special balls → amulets → cards) through a `ScoreModifier` interface, so T2-15 can register them.
- Rounding only at the end.
- A complete `ScoreBreakdown` so the UI can animate "points × multi".

## Acceptance criteria
- [ ] All T1-08 cases pass.
- [ ] The 1,2,4,5,6 case gives factors 1.0/1.2/1.0/1.2/1.4.
- [ ] Pure function and 95% or more coverage.
