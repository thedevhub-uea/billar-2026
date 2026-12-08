# T2-05 · Golden tests and determinism

| Field | Value |
|---|---|
| Level | Second year |
| Milestone | H1 |
| Size | M |
| Depends on | T2-03 (in parallel with T2-04) |
| Requirements | NFR-02, NFR-07, PHY-01…04 |
| Assigned to | |
| Reviewer | |

## Goal
Make sure physics can't break without anyone noticing, and that the same shot gives the same result.

## Deliverables
- A `pnpm golden:update` tool that saves approved results to `physics/__golden__/*.json`.
- At least 20 golden cases: head-on hit, cut shot, cushion, corner, pocket, draw, follow, side spin, break, frozen balls, ball in the jaws, etc.
- FPS-independence test: the same shot replayed with a render loop at 30, 60 and 144 Hz gives the same final state.
- Replay test: the same seed and inputs give identical events.
- A script that runs the golden tests on Chrome, Firefox and WebKit (Playwright) and **measures** cross-browser divergence (report only, doesn't fail).
- Benchmark: average `simulateShot` time for a break.

## Acceptance criteria
- [ ] CI fails if a golden result changes without being explicitly regenerated.
- [ ] A report in `docs/` with the measured cross-browser divergence.
- [ ] `simulateShot` for a break takes under 20 ms on the reference machine (the CPU needs this).
