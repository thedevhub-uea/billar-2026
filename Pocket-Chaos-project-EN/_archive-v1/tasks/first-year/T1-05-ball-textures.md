# 🎱 Painting the balls with code

**For:** a first-year student · **Working with:** whoever owns the 3D graphics · **Roughly:** one week · *Card T1-05*

Every pool ball has its colour, its number and, for half of them, a stripe. Instead of hunting for images online (with their licensing and quality problems), we're going to **draw them with code**. That way they always look sharp, and if one day we want crazy-coloured balls, it takes a minute to change.

**How the idea works:** you draw on a rectangle, as if it were the ball's skin stretched out flat (like a world map), and then the program wraps it around the sphere. Balls 1 to 8 are solids: all one colour with a white circle and the number. Balls 9 to 15 are white with a coloured band around the middle.

**Where to start:**
1. Write a function that, given a number, returns the drawing for that ball.
2. Use the usual colours: 1 yellow, 2 blue, 3 red, 4 purple, 5 orange, 6 green, 7 maroon and 8 black.
3. Put the number on twice, once on each side, so it can be read however the ball turns.
4. Build a page showing all 16 balls spinning, and show it to the club.
5. Once that works, design the look of the **special balls** (explosive, ghost, golden…). They should also be told apart by a drawing or pattern, not just colour.

**You'll know it's right when…** you can read the number on any ball from the top-down view, and the special balls can be told apart even in black and white.

**About AI:** ask it what an "equirectangular texture" is if you get lost; that's what you're making.
