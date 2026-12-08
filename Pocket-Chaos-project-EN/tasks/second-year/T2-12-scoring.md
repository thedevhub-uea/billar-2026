# ✖️ The point-counting machine

**For:** a second-year student · **Roughly:** a couple of weeks · *Card T2-12* · **You'll mentor** whoever writes the scoring test cases.

Here's the "Chaos" heart of the game. Every shot turns into points depending on how many balls drop, whether they're in order, how many cushions they hit and which powers the player has. If this goes wrong, the player notices straight away and stops trusting the game. Your challenge is to make the count **exact, always consistent and easy to show** on screen.

**What we need** (the full rules are in `docs/04`, section 3.3):
- Points per ball, plus a bonus for each cushion it hit before dropping. If it doesn't drop, it counts for nothing.
- The streak: each ball that follows the previous one in number adds a little to the multiplier, and the streak lasts across shots until it's broken.
- The multiplier for potting several balls in the same shot.
- The Chaos Clear: clearing the table in one go with at least three balls.
- A tidy place where cards, amulets and special balls can hook in their effects, always in the same order.
- A full breakdown of each shot, so the HUD can show "points × multiplier = total" step by step.

**You have help:** a first-year teammate will write the "answer key" before you: dozens of situations with their expected result. When your code passes them all, you're on track. Go through the odd cases together.

**You'll know it's right when…** all your teammate's cases pass, and the example with balls 1, 2, 4, 5 and 6 gives exactly what the rules say.

**Watch out:** if you find something the rules don't make clear, don't decide it on your own: bring it to the meeting.
