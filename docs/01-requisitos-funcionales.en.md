# Functional requirements (FR)

**Origin:** C = confirmed by the sponsor · R = team recommendation (see [06-decisions.md](06-decisiones.en.md)).
**Priority:** M = must have (MVP, H1–H5) · S = target version (H6–H8) · F = future.

| ID | Requirement | Origin | Prio. | Milestone | Acceptance criterion | US |
|---|---|---|---|---|---|---|
| FR-01 | Play games against the CPU locally | C | M | H3 | A Duel can be completed with no network and no human opponent | US-20 |
| FR-02 | Interchangeable 2D (top-down) and 3D (perspective) views | C | M | H2 | Switching view mid-shot keeps the state and the score | US-03 |
| FR-03 | Aim, choose power and spin, and shoot | C | M | H2 | You can't shoot while balls are moving | US-01, US-02 |
| FR-04 | Satisfying sound when potting | C | M | H4 | Every potted ball makes a sound; volume is adjustable | US-12 |
| FR-05 | Colourful look and confetti on the last ball | C | M | H4 | Confetti fires when the table is cleared and the table stays readable | US-13 |
| FR-06 | Numeric-order streak +0.2 | C (rule R) | M | H4 | 1,2,4,5,6 → factors 1.0/1.2/1.0/1.2/1.4 | US-08 |
| FR-07 | ×N multiplier for balls in the same shot (×2 for two) | C | M | H4 | 2 balls → ×2, 3 → ×3, none counted twice | US-09 |
| FR-08 | Chaos Clear: WIN by potting all remaining balls (at least 3) in one shot | C (rule R) | M | H4 | Round or game won and ×3 | US-10 |
| FR-09 | +25 per cushion for a potted ball | C | M | H4 | A ball that doesn't drop scores no cushions | US-08 |
| FR-10 | Special balls purchasable every round | C | M | H5 | The price is charged and the effect applies only that round | US-15 |
| FR-11 | Permanently unlockable amulets | C | M | H5 | An unlock persists after reloading and in new runs | US-16 |
| FR-12 | Ability card after each round (choose 1 of 3) | C (extended R) | M | H5 | 3 cards are offered and the chosen one is kept | US-17 |
| FR-13 | American (15 balls) and Classic (9-ball) tables | C (interp. R) | S | H6 | Both racks and rule sets work | US-21 |
| FR-14 | Easy: direction and bounce guide | C | M | H2 | The cue ball's first bounce is drawn | US-04 |
| FR-15 | Normal: direction only | C | M | H2 | The bounce is not drawn | US-04 |
| FR-16 | Hard: no guide | C | M | H2 | No guide is drawn | US-04 |
| FR-17 | Slow motion on combos | C | M | H4 | Slows down according to the rules table without changing the result | US-11 |
| FR-18 | Persist Chips (permanent currency) and progress on the club server | C | S | H7 | With an account, progress is recovered on another device | US-24 |
| FR-19 | Run locally with no external server | C | M | H2 | The game and the CPU work offline once built | US-23 |
| FR-20 | Global leaderboards | C | F | H9 | — | — |
| FR-21 | Guest mode and account | R | S | H7 | You can play without an account; with one, progress syncs | US-24 |
| FR-22 | Export and import the save | R | S | H7 | A versioned JSON can be imported in another browser | US-25 |
| FR-23 | 20-round run with targets and limited shots | R | M | H5 | Win on reaching the target; lose on running out of shots | US-14 |
| FR-24 | Re-rack if the table is cleared with shots remaining | R | M | H5 | Balls are racked again and play continues | US-14 |
| FR-25 | Shop with coins, interest and reroll | R | M | H5 | Correct price and balance; never a negative balance | US-15 |
| FR-26 | Bosses: modifiers (R5, R15) and duels (R10, R20) | R | S | H6 | Each boss applies its effect | US-18 |
| FR-27 | 8-ball and 9-ball Duel against a 3-level CPU | R | M/S | H3/H6 | Win, loss and foul rules applied | US-20 |
| FR-28 | Visible score breakdown (points × multi) | R | M | H4 | The HUD shows base, multipliers and total | US-09 |
| FR-29 | Playable tutorial of the first round | R | S | H8 | A new player completes R1 with guidance | US-26 |
| FR-30 | Audio, effects, slow-motion and quality settings | R | M | H4 | Changes apply and are saved | US-27 |
| FR-31 | "Close!" feedback when a ball hits the jaws and stays out | R | S | H4 | Detected and shown | US-12 |
| FR-32 | Run summary and local records | R | S | H5 | Statistics and per-difficulty records are shown at the end | US-19 |
