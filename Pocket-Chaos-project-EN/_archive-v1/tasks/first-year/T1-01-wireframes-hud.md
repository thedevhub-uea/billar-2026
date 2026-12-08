# 📊 What the player sees while playing

**For:** a first-year student · **Working with:** whoever owns the game engine · **Roughly:** a couple of weeks · *Card T1-01*

When you play, your eyes are on the table, but every so often you glance at the corner to see how you're doing: how many shots are left, how far you are from the target, whether you're on a streak… That information floating over the game is called the **HUD**, and it's your territory. If it's done well, the player barely notices it; if it's done badly, it covers the table or confuses them.

**What it needs to show:** which round you're in and how many points it asks for, a bar that fills up towards the target, the shots left (better as icons than as a number), your current streak ("Streak ×1.4"), your coins, the amulets you're wearing and the cards in your hand.

**The star moment:** when the player pots balls, we want them to watch the score being built. First the points appear, then the multiplier, and then the total counts up with its own sound. That's what makes a good shot feel *huge*.

**Where to start:**
1. Read the scoring section of the rules (`docs/04`) to understand what each number means.
2. Sketch on paper how it all fits, one version for a wide screen and one for a squarer one. Show it to your second-year teammate before writing any code.
3. Build it in React from small pieces: one for the target bar, another for the shots, another for the streak…
4. Don't wait for the game to exist: make up some game data and build a test page with buttons like "simulate a double" or "break the streak" to see how your HUD reacts.

**You'll know it's right when…** someone who doesn't know the game looks at the screen for three seconds and can tell you how the game is going. And when no pocket is covered.

**A tip:** the numbers must always be easy to read, with good contrast and without jumping around when they change. We'll show you how to check this.

**About AI:** it can help a lot with CSS and animations, but write the components yourself and understand every line.
