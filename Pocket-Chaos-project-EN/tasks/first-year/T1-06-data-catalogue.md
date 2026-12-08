# 📖 The game's book of powers

**For:** a first-year student · **Working with:** whoever owns the abilities · **Roughly:** one week · *Card T1-06*

Pocket Chaos has special balls, amulets and cards, each with its name, effect, price and how rare it is. All of that is described in the rules (`docs/04`, section 7), but the game can't read a document: it needs someone to turn it into **data** it understands. And while you're at it, to write it so any player gets it the first time.

**What you'll do:**
1. With your second-year teammate, decide what information each power stores: name, description, type, rarity, price, icon and how it's unlocked.
2. Move the whole catalogue into a file in the project.
3. Write the descriptions as if you were explaining them to a friend at break time: short, with concrete numbers and no waffle. "×3 points on the shot it drops in" works. "Considerably increases the score" doesn't.
4. Write a small test that warns if two powers share the same internal name, if something you can buy has no price, or if an amulet doesn't say how it's unlocked.
5. **Invent three new cards** of your own and present them to the club. The best ones go into the game.

**You'll know it's right when…** you show the descriptions to two people who don't know the game and they know what each power does without asking you.

**Why it matters:** the better this catalogue is, the easier it will be to add new powers without touching the game's code. You're building the foundation of the whole roguelike side.
