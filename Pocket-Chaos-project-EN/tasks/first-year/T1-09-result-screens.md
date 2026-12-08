# T1-09 · Win, loss and summary screens

| Field | Value |
|---|---|
| Level | First year |
| Milestone | H5 |
| Size | S |
| Mentor | Owner of T2-14 |
| Requirements | FR-32, US-19 |
| Assigned to | |

## Screens
- **Round won:** points scored vs target, coins broken down (base + unused shots + interest) adding up one by one.
- **Run lost or won:** round reached, best shot, max streak, max multi, Chaos Clears achieved, Chips earned, personal-record notice, and "Another run" and "Menu" buttons.
- **Chaos Clear:** the big "CHAOS CLEAR!" banner that goes with T1-04's confetti.

## Guided steps
1. Build the components with fake data.
2. Animate the numbers counting up (with `requestAnimationFrame`).
3. Add a "Copy result" button that copies a shareable text, for example: `Pocket Chaos · Round 12 · Best shot 4,820 · Seed ABC123`.

## Acceptance criteria
- [ ] Animations can be skipped with a click or Space.
- [ ] With `prefers-reduced-motion`, the numbers appear immediately.
