# ✨ Magic balls, amulets and cards

**For:** a pair of second-year students · **Roughly:** three or four weeks · *Card T2-15* · **You'll mentor** whoever turns the power catalogue into data.

This is what turns a pool game into Pocket Chaos. A ghost ball that passes through another, an explosive one that pushes everything near it, an amulet that doubles cushion points, a card that undoes your last shot… Your challenge is to build the system that makes all these powers work, and to make adding a new one as easy as filling in a card.

**There are three kinds of power:**
- **Ones that change the points** (Rainbow, which multiplies by 3, Diamond…). They hook into the point-counting machine.
- **Ones that change the physics** (Ghost, Frozen, Explosive, Magnet, Giant Pocket). These are the delicate ones: they must respect that a shot always gives the same result, and the CPU and slow motion have to take them into account.
- **Ones that change the game** (extra shots, extra coins, undoing a shot).

**What we need:**
- The whole catalogue in `docs/04`, section 7, working.
- Amulets unlocked forever by completing challenges, with up to three worn at once.
- The permanent Chips shop, where amulets and cosmetics are unlocked.
- "Second Chance" able to put the game back exactly as it was before the last shot.

**You'll know it's right when…** you can add a new points card without touching the game engine, and when the CPU still predicts correctly with special balls on the table.
