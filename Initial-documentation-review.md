# Pocket Chaos · Initial documentation review

Date: 2026-12-08
Scope: review of the documentation (`Pocket-Chaos-docs/`). There is no code yet; this assesses the design, not a playable game.

---

## 1. Strengths

- **Solid technical architecture.** 2D physics with a fixed timestep and sub-steps, rules as pure functions, and the CPU in a Web Worker using the same physics engine. This is the right approach, and the reference study is put to good use.
- **Slow motion is well thought out.** Pre-simulating the shot and replaying it with scaled time lets the slowdown start *before* the event without changing the physical result.
- **Honest documentation.** It separates what the sponsor confirmed (C) from proposals (P) and records the blocking questions (D-01…D-12).

---

## 2. Issues found

### 2.1 Playing against the CPU conflicts with the roguelike (D-02) — top priority
The reference model (Balatro) works because it is single-player against a points target. In turn-based pool, every ball the CPU pots is one fewer ball for the player's combos. The order, double and clear multipliers depend on controlling the table, which the CPU breaks.

**Proposal:**
- Roguelike mode: the player plays alone, with limited shots and a points target.
- The CPU is kept for traditional pool mode, or as a "boss" that changes the round's conditions.

### 2.2 The numeric-order rule is inconsistent (D-03)
Confirmed example: sequence 1,2,4,5,6 → 1,2,5,6 count. But:
- Ball 1 starts a streak and **counts**.
- Ball 4 starts a streak and **does not count**.

No single rule produces that result. Consistent options:

| Option | Rule | Result for 1,2,4,5,6 |
|---|---|---|
| A | The ball that starts a streak does not count | 2, 5, 6 count (max factor 1.2 per segment) |
| B | The ball that starts a streak does count | 1, 2, 4, 5, 6 count |

**Action:** the sponsor should choose before test SCORE-01 is written.

### 2.3 Scope too large for 14 volunteers with no schedule
It includes 2D+3D, CPU, a roguelike with shop/cards/amulets, carom, Django + PostgreSQL, cross-device sync and a PWA. High risk of never shipping any version.

**Proposed cuts:**
- **Out of the first version:** carom (different geometry, rules and AI; practically a second game).
- **Postpone:** backend and accounts. Local saving is enough until H7.
- **Absolute priority:** the shot must "feel good". If it doesn't, no multiplier can make up for it.

### 2.4 Multipliers grow out of control
Order × double × cards × amulets × Rainbow (x3) all multiply each other, and the round curve reaches 400,000 with no balancing at all. That is normal for a roguelike, but it needs an early score-balance simulation (spreadsheet or script).

### 2.5 "All at once" WIN becomes trivial (D-04)
If "all remaining balls" counts, potting the last ball would always be a WIN. Require a minimum number of balls in the same shot, or the full initial rack.

---

## 3. Recommended next step

Before expanding the documentation further, build a **minimal prototype (H1–H2)**:
- Top-down table, aiming, power and shot.
- Basic physics with cushions and pockets.
- Base scoring in single-player mode.

With that playable, settle D-01, D-02, D-03 and D-04 by testing the game rather than on paper.

---

## 4. Decisions to take to the next meeting

| ID | Question | Recommendation |
|---|---|---|
| D-01 | Does "classic" mean carom or pool? | Pool; carom out of v1 |
| D-02 | How is a roguelike round won? | Single-player with a points target; CPU in another mode or as a boss |
| D-03 | Numeric-order rule | Choose option A or B (the current example is inconsistent) |
| D-04 | WIN condition | Minimum balls in one shot, or the full rack |
| — | Multiplier balance | Early simulation before fixing the round curve |
| — | Backend | Postpone until H7 |
