# T1-02 · Main menu, mode selection and settings

| Field | Value |
|---|---|
| Level | First year |
| Milestone | H2 |
| Size | M |
| Mentor | Owner of T2-09 |
| Requirements | FR-30, US-21, US-27 |
| Assigned to | |

## What you'll do
The screens that appear before playing.

## Screens
1. **Main menu:** Play Run, Duel, Continue (only if there's a saved game), Settings and Credits.
2. **New Run:** choose the aid difficulty (Easy, Normal or Hard) and, optionally, a seed.
3. **Duel:** choose the table (American or Classic), mode (Chaos or classic) and CPU level.
4. **Settings:** master, music and effects volume; effect intensity; slow motion (on, reduced or off); graphics quality (auto, high or low); default view (2D or 3D).

## Guided steps
1. Ask your mentor which routing or state library is used (or whether a simple `screen` state is enough).
2. Make each screen a component. It must be navigable with the keyboard (Tab and Enter).
3. Save settings in `localStorage` through a `useSettings()` hook.
4. When "Play" is pressed, call an engine function your mentor will give you (a `console.log` for now).

## Acceptance criteria
- [ ] The whole menu can be navigated without a mouse.
- [ ] Settings persist after reloading the page.
- [ ] "Continue" only appears if a saved game exists (simulate it with a variable).
- [ ] There's a Playwright E2E test: open Settings, change the volume, reload and check the value.
