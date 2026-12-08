# T2-16 · Bosses

| Field | Value |
|---|---|
| Level | Second year |
| Milestone | H6 |
| Size | M |
| Depends on | T2-11, T2-15 |
| Requirements | FR-26, US-18 |
| Assigned to | |
| Reviewer | |

## Deliverables
- **The Guardian (R5):** two blocked pockets, with a clear visual cue and cover collision.
- **The Banker (R10)** and **Chaos (R20):** points duel alternating with the CPU, 6 shots each. The CPU uses "Chaos Duel" mode to score.
- **Blackout (R15):** turns off the guides.
- Boss intro screen with name, rule and avatar (assets from T1-12 or a placeholder).
- A `BossModifier` interface to add more bosses (Labyrinth, Mirror…) in the future.

## Acceptance criteria
- [ ] Each boss has a rule test and an integration test.
- [ ] A 5-person playtest: the boss is understood without explanation (record results in the PR).
