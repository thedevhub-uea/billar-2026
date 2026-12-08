## 🧭 Group 6 — Interface, Menus and Content

## 📋 Overview

This group of **first-year students** is in charge of everything the player reads and touches off the table: the main menu, the settings, the on-screen information during play, the shop, the card selection and the win and lose screens.

It also writes the game's content: the powers catalogue, the tutorial and the manual.

## 🎯 Goal

Build an interface that is easy to understand and pleasant to use, where every screen invites the player to keep going and anyone understands the game in two minutes.

## ⚙️ How It Works

### Menus and Settings

The main menu lets the player start a game in rounds mode or duel mode, continue a saved game and open the sound, graphics and difficulty settings.

### On-Screen Information

During play, the screen shows the round, the target, the shots left, the streak and the points. After each shot, a breakdown shows what it scored.

### Shop and Cards

Between rounds, the shop shows the available powers with their price and description, and the player chooses which cards to keep.

### Powers Catalogue

The group invents and describes the special balls, cards and charms: name, description, price and effect. The catalogue is written as data that Group 4 turns into mechanics.

### Tutorial and Manual

A playable tutorial teaches step by step how to aim, shoot and use powers, and a short manual sums up the rules.

### Links with Other Groups

- Works with **test data** from day one, without waiting for the others.
- Gives **Group 4** the powers catalogue and receives its round, shop and card data.
- Receives from **Group 3** the points breakdown of each shot.
- Uses **Group 7**'s visual style.
- **Group 5** helps it connect its screens to the game.

## 📌 Technical Requirements

- Sketch every screen before programming it
- Keep text separate from code so it can be translated (localisation system)
- Make every menu usable with the keyboard only
- Write the powers catalogue in a data format (for example, JSON) the game can read

## 💡 Suggestions

- Design on paper or in a sketching tool first and show it to the other groups
- Create reusable components such as `Button`, `Panel` and `PowerCard`
- Write power descriptions in short sentences with concrete numbers
- Test the tutorial with people who don't know the game and note where they get stuck

## ✅ Acceptance Criteria

- [ ] Menus can be used with the keyboard only
- [ ] Every screen works connected to the game
- [ ] Anyone understands what each power does by reading its description
- [ ] No player-facing text is written directly in the code
- [ ] Three new people complete the tutorial without help
