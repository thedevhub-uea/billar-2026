# T2-11 · CPU in a Web Worker

| Field | Value |
|---|---|
| Level | Second year (high difficulty) |
| Milestone | H3 |
| Size | L |
| Depends on | T2-04, T2-05, T2-10 |
| Blocks | T2-16 |
| Requirements | FR-01, FR-27, NFR-04, US-20 |
| Assigned to | A pair is recommended |
| Reviewer | |

## Goal
An "honest" CPU: it uses the same physics and rules as the player and sees nothing the player can't.

## Algorithm
1. Generate candidates: for each legal ball × pocket pair, calculate the **ghost ball**. Discard blocked paths and cuts sharper than about 80°.
2. For each candidate, try 3–5 power levels and 2–3 spins.
3. Simulate with `simulateShot` and score: foul (−), legal ball potted (+), cue-ball position for the next shot (+), combo points in Chaos Duel (+).
4. Refine the top 5 with small variations.
5. Add seeded Gaussian error by level: Easy σ = 3°, Normal 1.5°, Hard 0.5° (as a guide).

## Deliverables
- `ai/worker.ts` with a request and response message, cancellable, with time and candidate-count limits.
- A legal *fallback* shot if there are no candidates.
- Ball-in-hand placement for the CPU.
- A small "thinking" animation in the UI.
- Test tool: CPU vs CPU over N games, with win statistics per level.

## Acceptance criteria
- [ ] Decides in 2 s or less on Hard and the UI doesn't freeze (measured).
- [ ] Hard CPU beats Easy CPU in more than 80% of 100 games.
- [ ] If the Worker is cancelled, the game continues with a legal shot.
