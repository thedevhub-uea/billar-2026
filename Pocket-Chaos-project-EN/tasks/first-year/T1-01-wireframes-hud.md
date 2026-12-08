# T1-01 · Wireframes and HUD with mock data

| Field | Value |
|---|---|
| Level | First year |
| Milestone | H0–H2 |
| Size | M |
| Mentor | Owner of T2-09 |
| Depends on | Nothing to start (you work with fake data) |
| Requirements | FR-28, NFR-09, US-09 |
| Assigned to | |

## What you'll do
Design and build in React the **HUD**: the information shown over the table while playing.

## What the HUD must show
- Current round and target, with a progress bar of the score towards the target.
- Shots left, shown as icons.
- Active streak: the last number and the factor (for example, "Streak ×1.4").
- Breakdown of the last shot: **points × multi = total**, animated.
- Coins.
- Equipped amulets (3 slots) and cards in hand (2).
- 2D/3D view toggle and pause button.

## Guided steps
1. Read [docs/04](../../docs/04-rules-and-design.md) §3 to understand what each value means.
2. Sketch 2 layouts on paper or in Excalidraw/Penpot (free): one for widescreen and one for 4:3. Show them to your mentor.
3. Create `ui/hud/` with small components: `<RoundGoal>`, `<ShotsLeft>`, `<StreakMeter>`, `<ScoreBreakdown>`, `<Coins>`, `<AmuletSlots>` and `<CardHand>`.
4. Create `ui/hud/mockRunState.ts` with an invented `RunState` (the type is in `packages/shared`).
5. Build a `/dev/hud` test page where buttons change the fake data ("simulate double", "break streak"…).
6. Add the breakdown animation: first the points appear, then the multi, and the total counts up.

## Acceptance criteria
- [ ] The HUD doesn't cover any pocket (check against a screenshot of the table).
- [ ] Numbers use tabular figures, and contrast is at least 4.5:1 (check with a *contrast checker*).
- [ ] Everything works with fake data only. Your mentor then wires it to the real store.
- [ ] There's a component test (Vitest + Testing Library) for `<ScoreBreakdown>`.

## You'll learn
React components, props, state, CSS and component testing.

## Using AI
Ask for help with CSS and animations, but **write the components yourself** and understand every line.
