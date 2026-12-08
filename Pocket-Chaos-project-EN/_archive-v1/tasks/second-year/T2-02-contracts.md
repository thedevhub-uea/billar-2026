# 🤝 The team's common language

**For:** a second-year student · **Roughly:** one week · *Card T2-02* · **Comes right after the repository:** almost everything depends on it.

Imagine that whoever does the physics calls one thing a "potted ball" and whoever does the sounds expects something else. The game never makes a sound and nobody knows why. To avoid that we need a **common language**: how we describe a ball, a table, a shot, what happens during the shot and the state of a game. You write that language, and the rest of the team will use it every day.

**What we need:**
- Shared definitions for everything important: balls, table, shot, events (collision, cushion, ball potted, "close"…), rule results, score breakdown and run state. There's a first draft in `docs/05`; improve it.
- The table and pocket dimensions, and a way to rack the balls at the start (a triangle of 15 and a diamond of 9).
- A messaging system so any part of the game can announce "a ball just dropped" and other parts react (the sound plays, the confetti fires, the score goes up).
- A seeded random-number generator, so two games with the same seed are identical.
- **Sample data** (tables and shots already worked out) so the graphics and menu people can work without waiting for physics.

**The most important part isn't the code:** once you have it, explain it to the team in ten minutes. If people don't understand it, it's no use.

**You'll know it's right when…** the person doing the HUD and the person doing the physics can each work on their own and, when it's put together, it fits first time.

**A rule from here on:** changing this common language needs approval from two people and a heads-up in the club group.
