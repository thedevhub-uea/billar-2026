# 🔁 The conductor of the orchestra

**For:** a second-year student · **Roughly:** a couple of weeks · *Card T2-09* · **You'll mentor** whoever does the HUD, the menus and the tutorial.

We have physics, graphics, menus, sounds… but someone has to decide **what happens when**: now you're aiming, now the balls are rolling, now the points are counted, now it's the CPU's turn, now the shop opens. That's the game engine, the conductor of the orchestra. Your challenge is to make everything flow without anything tripping over anything else.

**What we need:**
- The phases of a game clearly defined, with clear transitions: menu, round intro, placing the cue ball, aiming, charging, calculating the shot, playing it back, evaluating, CPU turn, end of round, cards, shop… If something tries to skip a step, it should be obvious.
- The game loop: the picture updates smoothly, can be sped up or slowed down (for slow motion), and pauses if you switch tabs.
- The key idea: the shot is **calculated in full** the moment the player releases, and then **played back** on screen. That way we know in advance when the balls will drop, and slow motion can start early.
- A bridge so the menus and the HUD can read what's happening in the game without touching it.
- A first free-practice mode: shooting with no rules, just for the fun of it.

**You'll know it's right when…** you can play a free practice in 2D and 3D with balls dropping, and when in slow motion the result is exactly the same as at normal speed.

**Your other role:** you'll be supporting three first-year teammates. Set aside time for them; it's part of the task.
