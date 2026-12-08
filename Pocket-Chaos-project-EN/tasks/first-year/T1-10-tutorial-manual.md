# T1-10 · Tutorial and user manual

| Field | Value |
|---|---|
| Level | First year (a pair is recommended) |
| Milestone | H8 (the manual can start earlier) |
| Size | M |
| Mentor | Owner of T2-09 |
| Requirements | FR-29, US-26 |
| Assigned to | |

## What you'll do
Make someone who has never played understand the game in 2 minutes.

## Deliverables
1. **Manual** (`docs/manual.md` and a "How to play" screen in the menu): controls, how scoring works (with 3 illustrated examples), what coins, Chips, cards, amulets and special balls are, and the bosses.
2. **Playable tutorial:** a guided round with step-by-step messages:
   1. "Move the mouse to aim".
   2. "Hold and release to shoot".
   3. "Pot ball 1"; then "Now ball 2: streak!".
   4. "Try to pot two balls at once".
   5. "Choose a card".
   - Each step waits for the action to be completed. It can be skipped.
3. A prepared table (a special easy rack) for the tutorial.

## Guided steps
1. Play yourself (or watch someone play) and note everything that's confusing.
2. Write the manual in short sentences.
3. Implement the tutorial as a list of `{ message, condition }` steps that listens to the event bus (your mentor will help).
4. **Playtest:** 3 people who don't know the game. Note where they get stuck and fix it.

## Acceptance criteria
- [ ] 3 out of 3 new players complete the tutorial without help.
- [ ] The tutorial is offered only the first time, and can be replayed from the menu.
