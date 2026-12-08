# T1-08 · Scoring tests (test cases)

| Field | Value |
|---|---|
| Level | First year |
| Milestone | H4 (can start in H0) |
| Size | S |
| Mentor | Owner of T2-12 |
| Requirements | FR-06…FR-09, US-08…US-10 |
| Assigned to | |

## What you'll do
Before the scoring engine exists, write down **what the result should be** in each case. It's like writing the answer key to an exam before marking it. This technique is called TDD.

## Guided steps
1. Study [docs/04 §3.3](../../docs/04-rules-and-design.md) carefully. Work through 3 examples by hand on paper.
2. Create `scoring/__tests__/cases.test.ts`. Each case describes the events (which balls drop, in what order and with how many cushions) and the expected result.
3. Minimum cases (at least 25):
   - 1 ball, no cushions → 100.
   - 1 ball with 2 cushions → 150.
   - Ball with 2 cushions that does **not** drop → 0.
   - Double with no cushions and non-consecutive balls (3 and 7) → (100+100)×2 = 400. Double with 1 and 2 → (100+120)×2 = 440.
   - The sequence 1,2,4,5,6 in separate shots → factors 1.0/1.2/1.0/1.2/1.4.
   - A streak that survives a missed shot.
   - A streak broken by a foul.
   - Chaos Clear with 3 balls remaining; a case with 2 balls remaining (not a Chaos Clear).
   - A ball with 6 cushions (capped at 4).
   - Two balls dropping on the same tick (tie broken by number).
   - Cases with sample modifiers (×2 and ×3) to check the order.
4. Mark the tests as `it.todo` or `it.skip` until the engine exists. Your mentor will then enable them.
5. If you find a case the rules don't make clear, **write it down** and bring it to the meeting. That's a great result too.

## Acceptance criteria
- [ ] 25 or more cases, each with a comment explaining the calculation.
- [ ] At least 1 ambiguity in the rules detected and documented (or confirmation that there are none).
