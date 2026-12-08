# T2-22 · Balance simulator

| Field | Value |
|---|---|
| Level | Second year (ideal for someone strong in AI and data) |
| Milestone | H5–H6 |
| Size | M |
| Depends on | T2-12, T2-14 (T2-11 for bot players) |
| Requirements | D-07 |
| Assigned to | |
| Reviewer | |

## Context
Multipliers multiply each other and the target curve reaches 45,000. Without data, the game will be trivial or impossible. This task puts numbers on the fun.

## Deliverables
- A headless Node script that plays N runs with a CPU-based bot at different levels and with different shop strategies (random, greedy, streak-focused…).
- Metrics: % of runs reaching each round, distribution of points per shot, frequency of doubles, triples and Chaos Clears, coins per round, and the most-picked abilities in winning runs.
- A report with charts (notebook or HTML) and a **proposed set of values** for `run/config.ts`.
- Suggested design target: the normal bot reaches R5 in 70% of runs, R10 in 35% and wins 5–10%.

## Acceptance criteria
- [ ] 10,000 simulated runs in under 10 minutes (parallelise with Workers or `worker_threads`).
- [ ] A PR with the new configuration and its data-backed justification.
- [ ] At least one "broken" ability combination detected and documented.
