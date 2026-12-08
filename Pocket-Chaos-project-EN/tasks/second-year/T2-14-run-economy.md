# T2-14 · Run: rounds, targets and economy

| Field | Value |
|---|---|
| Level | Second year |
| Milestone | H5 |
| Size | L |
| Depends on | T2-12, T2-09 |
| Blocks | T2-15, T2-17, T2-22 |
| Mentor for | T1-07, T1-09 |
| Requirements | FR-23, FR-24, FR-25, FR-32, US-14, US-15, US-19 |
| Assigned to | |
| Reviewer | |

## Goal
The roguelike loop from [docs/04 §3](../../docs/04-rules-and-design.md) as pure logic (`run/`) wired into the engine.

## Deliverables
- `RunState` and the functions `startRun(seed, difficulty)`, `startRound`, `applyShot(score)`, `endRound`, `generateShop`, `buy`, `reroll` and `chooseCard`.
- Shots per table, target per round (table in `run/config.ts`), win on reaching the target and loss when out of shots.
- Re-rack when the table is cleared.
- Coins: base, unused shots and interest. Prices by rarity. Shop reroll with rising cost. No negative balance.
- All randomness from the run's RNG.
- Run statistics (best shot, max streak, max multi, coins earned) and local records per difficulty.

## Acceptance criteria
- [ ] A full 20-round run can be played from start to finish (with placeholder bosses).
- [ ] With the same seed, the shop and cards are identical.
- [ ] Tests for buying without balance, repeated rerolls and end of run.
