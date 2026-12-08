# 🤖 An opponent that thinks

**For:** a pair of second-year students who want a serious challenge · **Roughly:** three or four weeks · *Card T2-11*

Playing against the CPU should feel like playing against a person: someone who thinks, who sometimes nails it and sometimes misses. And it must be **honest**: it uses the same physics and rules as you, no cheating. Your challenge is to build that opponent and have it think without freezing the screen.

**The idea we suggest:**
1. Look at which balls can be potted in which pockets, and discard impossible shots (with another ball in the way, or absurd angles).
2. For each possible shot, try several powers and spins by simulating them with the real physics.
3. Score each result: does it pot a ball? Is it a foul? Where does the cue ball end up for the next shot?
4. Keep the best ones and fine-tune them a little.
5. Add a small deliberate error, bigger the easier the level. That way the easy CPU misses like a beginner and the hard one barely misses at all.

**What we need:**
- All that calculation done in the background, without the screen locking up, and with a time limit.
- If something goes wrong, the CPU at least plays a legal shot.
- The CPU also knows how to place the cue ball when it's its turn.
- A tool to pit CPU against CPU many times and check the levels are well separated.

**You'll know it's right when…** the hard CPU beats the easy one almost every time, decides in a couple of seconds at most, and a teammate says "what a shot from the machine!".

**It's your call how:** the idea above is a suggestion. If you come up with something better, go for it.
