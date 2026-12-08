# T1-07 · Shop and card screens

| Field | Value |
|---|---|
| Level | First year |
| Milestone | H5 |
| Size | M |
| Mentor | Owner of T2-14 |
| Depends on | T1-06 (catalogue), or fake data to start |
| Requirements | FR-10, FR-12, FR-25, US-15, US-17 |
| Assigned to | |

## Screens
1. **Choose a card** (after winning a round): 3 large cards with icon, name and description. Click one and confirm.
2. **Shop:** 2 special balls and 1 amulet, with price, coin balance, reroll button (with its cost), equipped amulet inventory (3 slots, with the option to sell or replace) and a "Next round" button.
3. **Chips shop** (from the main menu): cosmetics and amulets unlockable with Chips.

## Guided steps
1. Design the "card" as a reusable `<AbilityCard entry={...} />` component, with a rarity border and label (not colour alone: add text and shape).
2. Build the screens with fake data.
3. Buy buttons are disabled when there isn't enough balance, with a "You need X more coins" message.
4. Ask your mentor for the engine API (`buy`, `reroll`, `chooseCard`) and wire it up.
5. Add small animations: the card flips when it appears and coins tick down when buying.

## Acceptance criteria
- [ ] You can't buy without enough balance (UI and test).
- [ ] Rarity can be told apart in greyscale.
- [ ] Fully usable with the keyboard.
