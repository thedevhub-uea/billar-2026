## ✨ Group 4 — Roguelike Mode: Rounds, Shop and Powers

## 📋 Overview

This group of **second-year students** builds what turns pool into Pocket Chaos. The main mode is a run of several rounds, where each round sets a points target with a limited number of shots.

Between rounds the player earns coins, visits a shop, picks cards and equips charms that change the way they play. Every few rounds a boss appears with special rules.

## 🎯 Goal

Build a game mode where every run is different, decisions between rounds matter and the player wants "just one more".

## ⚙️ How It Works

### Rounds

Each round sets a points target and a number of shots. If the player reaches the target, they move on to the next round; if they run out of shots, the run ends. The target rises as the player progresses.

### Coins and Shop

After clearing a round, the player earns coins depending on how they cleared it. They spend them in the shop on special balls, cards and charms.

### Powers

Special balls, cards and charms change the game: they multiply points, alter a ball's physics or modify the rules. Some charms are unlocked permanently for future runs.

### Bosses

Every few rounds a boss appears that changes the rules of the round (for example, blocked pockets or fewer shots) and forces the player to adapt.

### Links with Other Groups

- Receives from **Group 3** the score of each shot.
- Agrees with **Group 1** on the powers that change the physics.
- Receives from **Group 6** the powers catalogue and gives it the data for the shop and card screens.
- Gives **Group 5** the run state so it can be saved.

## 📌 Technical Requirements

- Implement the run state (round, coins, equipped powers) separately from the display
- Read powers from Group 6's data catalogue instead of hard-coding them
- Use a seed for random elements, so a run can be replayed
- Handle powers that combine with each other without breaking the scoring

## 💡 Suggestions

- Represent each power as an object with a type and some effects, instead of coding each one separately
- Use methods such as `startRound()`, `buyItem()` and `applyPowers()`
- Build a simulator that plays many automatic runs to tune targets and prices
- Playtest with classmates and note where they get bored or frustrated

## ✅ Acceptance Criteria

- [ ] A full run can be played from start to finish
- [ ] Every power in the catalogue works
- [ ] Bosses change the game in a clear way
- [ ] Difficulty is neither impossible nor boring in test runs
- [ ] In playtests with classmates, most want to play again
