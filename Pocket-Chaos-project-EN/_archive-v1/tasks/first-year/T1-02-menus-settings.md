# 🏠 The front door of the game

**For:** a first-year student · **Working with:** whoever owns the game engine · **Roughly:** a couple of weeks · *Card T1-02*

The first thing anyone sees when they open Pocket Chaos isn't the table: it's the menu. That's where they decide whether to play a run, a duel against the CPU, or carry on with the game they left halfway. It's also where they turn the volume down if they're in class, or turn off slow motion if it makes them dizzy. Your job is to make all of that **clear, quick and pleasant**.

**The screens we need:**
- **Main menu:** Play run, Duel, Continue (only if there's a saved game), Settings and Credits.
- **New run:** choose the difficulty (Easy, Normal or Hard) and, if someone wants, type in a "seed" to replay the exact same game as a friend.
- **Duel:** choose the table (American or Classic), the style (with Chaos scoring or classic) and how good the CPU is.
- **Settings:** volume levels, effect intensity, slow motion, graphics quality and default view (2D or 3D).

**Where to start:**
1. Ask your second-year teammate how screens are switched in the project. Something very simple may be enough.
2. Build each screen separately and test it.
3. Make the settings stick: if someone turns the volume down and reloads the page, the volume stays down.
4. When someone presses "Play", for now it's enough to show a message. Your teammate will connect it to the real game.

**You'll know it's right when…** you can go through every menu using only the keyboard (Tab and Enter), and a teammate can find any option without asking you where it is.

**About AI:** ask it for design ideas or to explain how to save data in the browser, but you must be able to explain any code you push.
