# T2-15 · Abilities engine (special balls, amulets and cards)

| Field | Value |
|---|---|
| Level | Second year |
| Milestone | H5 |
| Size | L |
| Depends on | T2-14, T1-06 (catalogue as data) |
| Blocks | T2-16 |
| Mentor for | T1-06 |
| Requirements | FR-10, FR-11, FR-12, US-15, US-16, US-17 |
| Assigned to | A pair is recommended |
| Reviewer | |

## Goal
A **data-driven** system where adding a new ability means writing a catalogue entry and, if needed, a small *handler*.

## Deliverables
- Three effect types:
  1. **Score modifier** (`ScoreModifier`, hooks into T2-12).
  2. **Physics modifier** (Ghost, Frozen, Explosive, Magnet and Giant Pocket): parameters or hooks in `physics/` without breaking determinism, and **also applied in prediction and the CPU**.
  3. **Run modifier** (Time, Clock, Extra Shot, Golden, Ancient Coin, Second Chance).
- Every entry in the [catalogue in docs/04 §7](../../docs/04-rules-and-design.md) implemented and tested.
- Amulet unlocks through achievements (persistent counters) and equipping in 3 slots.
- Permanent **Chips** shop (unlock amulets and cosmetics), with its pure logic; T1-07 builds the UI.
- "Second Chance": a full *snapshot* (table, score, streak and coins) before every shot.

## Acceptance criteria
- [ ] Adding a score-only card requires no engine changes (demonstrated in the PR).
- [ ] The Ghost ball passes through only its first ball collision (physics test).
- [ ] The CPU predicts shots correctly when special balls are present.
