# 🧮 Writing the scoring answer key

**For:** a first-year student · **Working with:** whoever owns scoring · **Roughly:** one week · *Card T1-08*

Before anyone codes how points are counted, someone has to say **what the result should be** in each situation. It's like writing the answer key to an exam before marking it. Later, when the code exists, your cases will tell us whether it's right or wrong. Many professional teams work like this, and it has a name: TDD.

**What you'll do:**
1. Read carefully how scoring works in the rules (`docs/04`, section 3.3) and work out three examples by hand, on paper.
2. Write at least 25 situations with their expected result and a sentence explaining the calculation. Some ideas:
   - One ball that drops without touching any cushion: 100 points.
   - One ball that touches two cushions and drops: 150.
   - One ball that touches two cushions and does **not** drop: 0.
   - Two balls at once that aren't consecutive (3 and 7): (100 + 100) × 2 = 400.
   - Two balls at once that are consecutive (1 and 2): (100 + 120) × 2 = 440.
   - Balls 1, 2, 4, 5 and 6 in separate shots: factors 1.0 / 1.2 / 1.0 / 1.2 / 1.4.
   - A streak that survives a missed shot, and another that's broken by a foul.
   - Potting the last three balls at once (Chaos Clear) and potting the last two (which isn't one).
3. Turn them into the project's test format. Your second-year teammate will show you how; for now they'll be "on hold" until the code exists.

**The best possible outcome:** finding a case where the rules aren't clear. If that happens, write it down and bring it to the meeting. It saves us a huge mess later.

**You'll know it's right when…** anyone in the club can read your cases and understand how scoring works without having read the rules.
