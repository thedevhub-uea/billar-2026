# T2-10 · Rules: 8-ball, 9-ball and fouls

| Field | Value |
|---|---|
| Level | Second year |
| Milestone | H3 (8-ball) / H6 (9-ball) |
| Size | M |
| Depends on | T2-04 |
| Blocks | T2-11 |
| Requirements | FR-01, FR-13, FR-27, US-05, US-20 |
| Assigned to | |
| Reviewer | |

## Goal
Pure functions `evaluate(stateBefore, ShotResult, context) → RuleResult` according to [docs/04 §3.3 and §4](../../docs/04-rules-and-design.md).

## Deliverables
- Common fouls: cue ball potted, no ball touched. In 9-ball, hitting a ball other than the lowest first.
- 8-ball: solids/stripes assignment, winning with the 8, and losing by potting the 8 early or together with the cue ball.
- 9-ball: win by legally potting the 9 (also on a combination).
- Turns: keep the turn when potting legally; ball in hand after a foul.
- Run rules (single-player): foul = streak lost and ball in hand; a potted cue ball respawns.
- Tests with hand-built `ShotResult`s (no real physics).

## Acceptance criteria
- [ ] `rules/` coverage of 90% or more.
- [ ] One test per row in the fouls table.
- [ ] No rule is applied twice (test with duplicated events).
