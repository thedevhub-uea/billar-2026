# 📜 The rules of good old pool

**For:** a second-year student · **Roughly:** a couple of weeks · *Card T2-10*

As well as the roguelike mode, Pocket Chaos has the Duel: traditional pool against the CPU. There, the usual rules apply, and they have to be right. Nothing is more annoying than losing on a foul that wasn't one. Your job is for the game to know, after every shot, whether there was a foul, whose turn it is and whether someone has won.

**What we need:**
- **8-ball:** whoever pots first takes solids or stripes; the 8 goes in last; potting it early, or together with the cue ball, loses the game.
- **9-ball:** you must hit the lowest ball left first; whoever legally pots the 9 wins, even on a combination.
- **Common fouls:** potting the cue ball or not hitting any ball. The opponent places the cue ball wherever they like.
- **Turns:** if you pot legally, you keep shooting.
- The version for the roguelike mode, where you play alone and a foul costs you your streak.

**How to work:** the rules don't need graphics or real physics. You can describe a shot by hand ("the cue ball hit the 3, the 3 and the 5 dropped") and check the verdict is right. The rules are in `docs/04`.

**You'll know it's right when…** someone in the club who plays real pool tries a hundred odd situations and can't find a single foul called wrongly.

**Thinking ahead:** 8-ball is needed earlier (for the first duel against the CPU); 9-ball can come later.
