## 🤖 Group 3 — Rules, Scoring and CPU

## 📋 Overview

This group of **second-year students** decides what each shot means. It applies the rules of pool, calculates the arcade-mode score and builds the CPU-controlled opponent.

The CPU plays with the same rules and the same physics as the player, without cheating, and with several difficulty levels.

## 🎯 Goal

Build fair rules, an exciting and easy-to-understand score, and a CPU that is a believable opponent: one that sometimes nails it and sometimes misses.

## ⚙️ How It Works

### Pool Rules

Using the log of each shot, the system decides whether there was a foul, whose turn it is and whether someone has won. Eight-ball rules come first, then nine-ball.

### Scoring

Each shot scores points based on what happened: balls potted, cushions touched, streaks in numerical order, combos of several balls at once and the Chaos Clear for emptying the table in one go. The result is delivered broken down so it can be shown on screen.

### CPU Opponent

The CPU looks for which balls can be potted and in which pockets, discards impossible shots, uses the physics to simulate several powers and spins for each possible shot, scores each outcome and keeps the best one. Then it adds a small deliberate error, larger the easier the level.

### Links with Other Groups

- Receives from **Group 1** what happens in each shot.
- Gives **Group 4** the score so rounds can progress.
- Gives **Group 6** the points breakdown to show on screen.

## 📌 Technical Requirements

- Implement rules and scoring as pure logic, without depending on the graphics
- Write the scoring test cases before the code
- Run the CPU in the background (Web Worker) with a time limit, so the screen doesn't freeze
- Make sure that, if something fails, the CPU takes at least one legal shot
- Make the CPU able to place the cue ball when it's its turn

## 💡 Suggestions

- Represent fouls and bonus types with enums
- Use functions such as `evaluateShot()`, `calculateScore()` and `chooseShot()`
- Build a tool that plays CPU against CPU many times to check the levels are well separated
- Start with a very simple CPU that aims at the nearest ball and improve it bit by bit

## ✅ Acceptance Criteria

- [ ] A full game against the CPU can be played
- [ ] No foul is called wrongly in the test cases
- [ ] The score matches every test case
- [ ] The CPU decides in a couple of seconds at most, without freezing the screen
- [ ] The hard CPU beats the easy one almost every time
