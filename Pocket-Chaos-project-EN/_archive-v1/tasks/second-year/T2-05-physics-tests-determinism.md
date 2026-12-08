# 🔒 Protecting the physics from ourselves

**For:** a meticulous second-year student · **Roughly:** a couple of weeks · *Card T2-05*

The physics will keep improving for months, and every improvement can break something without anyone noticing: one day draw stops working and we find out three weeks later. Your challenge is to build the **safety net**: a set of reference shots that check themselves every time someone changes something.

**What we need:**
- A collection of at least twenty reference shots saved with their approved result: head-on hit, cut shot, cushion, corner, pocket, draw, side spin, break, frozen balls, ball in the jaws…
- If someone changes the physics and one of those results changes, the system flags it. If the change was intentional, the reference is updated deliberately.
- Checks that the same shot gives the same result whether the game runs at 30, 60 or 144 frames per second, and that the same game with the same seed repeats exactly.
- A measurement of whether Chrome, Firefox and Safari give exactly the same result or not. It doesn't need fixing; we want to know.
- A measurement of how long one shot takes to calculate, because the CPU needs to simulate many, fast.

**You'll know it's right when…** someone breaks the physics by accident and the system warns them before it reaches the rest of the team.

**Why it matters:** thanks to this, the CPU, slow motion and replays can trust that a shot always gives the same result.
