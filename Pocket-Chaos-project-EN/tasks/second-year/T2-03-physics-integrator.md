# ⚙️ Making balls move like real balls

**For:** a second-year student who wants a serious challenge · **Roughly:** three or four weeks · *Card T2-03*

This is probably the most important task in the project. If the shot doesn't feel good, it doesn't matter how many multipliers, cards and confetti we add: the game won't hook anyone. Your challenge is to make a struck ball behave like on a real table: first it slides, then it rolls, it slows down gradually, with backspin it comes back, and with side spin it kicks off at an angle when it rebounds.

**What we need:**
- Ball movement on the table, calculated at a fixed rate (for example, 120 times per second) so the result is the same whether the computer is fast or slow.
- The switch from sliding to rolling, the slowing down, and the three kinds of spin: draw, follow and side.
- A way to "fire" a shot with direction, power and contact point, and to calculate it all the way until everything stops, recording what happened along the way.
- A debug window, however ugly, to watch the balls move without waiting for the 3D graphics.

**Non-negotiable:** this part can't depend on the graphics or the browser. It must be able to run on its own, so the CPU can simulate thousands of shots without drawing anything.

**It's your call how:** the technical study in the documentation folder explains a model that works well. Use it as a starting point, improve it or propose something else.

**You'll know it's right when…** someone in the club takes a shot and says "this feels like real pool". And when you can fire ten thousand random shots without any ball flying off to infinity.

**About AI:** ask it to derive the equations and check them against a hand-worked example. Write the tests yourself before asking it for the code.
