# Game rules and design (recommended version)

> This document sets the rules we build against. Where the original draft left something open, we pick the option that makes the game **more fun and easier to understand**. Anything changed from the sponsor's requirements is marked ⚠️ and recorded in [06-decisions.md](06-decisiones.en.md). All numbers are **starting values** and will be tuned with the balance simulator (part of the [roguelike mode](../tareas/04-roguelike.en.md) task) and playtests.

## 1. Fun principles

1. **Short rounds, 2–3 minutes.** A full run lasts 30–45 minutes.
2. **There is always something to chase:** the round target, the active streak and the next purchase.
3. **Risk vs reward:** the safe shot scores little; cushion shots, doubles and order score a lot.
4. **Failure never costs points.** You lose the shot and the streak, nothing more. Frustration stays low.
5. **You watch the score being built.** *Points × multiplier* are shown separately, then the total counts up with its own sound.
6. **Physics never lies.** Visual effects never change the outcome of a shot.

## 2. Tables (game types)

| Type | Balls | Rack | Used in |
|---|---|---|---|
| **American** | 15 numbered + cue ball | Triangle | Normal rounds and 8-ball Duel |
| **Classic** ⚠️ | 9 numbered + cue ball | Diamond, ball 1 at the front and 9 in the centre | Normal rounds and 9-ball Duel |

⚠️ "Classic" is implemented as **9-ball** (with pockets), not carom. Carom would need a different table, rules and AI, so it stays as a future extension. 9-ball fits naturally with the numeric-order multiplier.

Both tables share physics and geometry: 2.54 × 1.27 m table, 57.15 mm ball and 6 pockets.

## 3. Chaos Run mode (roguelike)

### 3.1 Structure
- **20 rounds in 4 acts** of 5 rounds.
- Each round announces its table at the start: acts 1 and 3 use American, acts 2 and 4 use Classic.
- Rounds 5 and 15 have a **modifier boss**. Rounds 10 and 20 are a **boss duel against the CPU** (see 3.6).

### 3.2 A round
- You have **limited shots**: 8 on American and 6 on Classic.
- You must reach the **points target**. The moment you reach it, the round is won.
- If you use up all your shots without reaching the target, **the run ends**.
- **Re-rack:** if you clear the table and still have shots, the balls are racked again and you keep playing.
- The cue ball starts in the kitchen. After a foul you get *ball in hand* anywhere on the table.

### 3.3 Scoring a shot

**Points per potted ball**
```
ballPoints = (100 + 25 × cushionsForThatBall) × orderFactor(at the moment it drops)
```
- `cushionsForThatBall`: the number of cushions that object ball touched during the shot before dropping. Capped at 4, counted once per contact. **A ball that doesn't drop scores nothing.** Cue-ball cushions don't count.

**Shot total**
```
shotTotal = round( Σ ballPoints × simultaneousMulti × abilityMulti )
```
- `simultaneousMulti` = **×N**, where N is the number of balls potted in the same shot (2 balls → ×2, 3 → ×3…). It doesn't matter if they drop at different moments; what counts is that it's the same shot.
- `abilityMulti` is the product of the multipliers from cards, amulets and special balls. They apply **in order**: special balls first, then amulets (left to right by slot) and cards last.

**Order streak (+0.2)** ⚠️
- A ball *continues the streak* if its number is **the previous one + 1**. Each continuation adds +0.2: `orderFactor = 1 + 0.2 × k`, where k is the number of consecutive continuations.
- The ball that **starts** a streak adds nothing (factor 1.0).
- An out-of-order ball **breaks** the streak and becomes the start of a new one.
- The streak **persists across shots** within the round. A shot that pots nothing doesn't break it; a foul does.
- If several balls drop in the same shot, they are ordered by the physical moment they dropped and, if tied, by number.
- Example 1,2,4,5,6 → factors 1.0 · 1.2 · 1.0 · 1.2 · 1.4. Balls 2, 5 and 6 count as streak.
  ⚠️ The sponsor's example said 1,2,5,6 count. That rule isn't consistent (ball 1 counts as a start, but ball 4 doesn't), so the version above is used. Pending confirmation.

**Chaos Clear (WIN)** ⚠️
- It happens when you pot **in a single shot every ball left on the table, as long as there are at least 3**.
- It gives an **extra ×3** to the shot, with maximum slow motion, a fanfare and confetti.
- In a Run, the round is won immediately even if the target hasn't been reached.
- In a Duel, the game is won immediately.
- The minimum of 3 stops potting the last ball from being a free WIN.

**Fouls**
| Foul | Consequence |
|---|---|
| Potting the cue ball | Streak lost, the shot doesn't score, ball in hand |
| Not touching any ball | Streak lost, ball in hand |
| Ball off the table | Not applicable (no vertical physics) |

There are no negative points (a fun decision). The foul already costs a shot.

### 3.4 Round targets (starting values)

| Act | R1 | R2 | R3 | R4 | R5 (boss) |
|---|---|---|---|---|---|
| 1 | 300 | 450 | 600 | 800 | 1,000 |
| 2 | 1,400 | 1,900 | 2,500 | 3,200 | boss duel (R10) |
| 3 | 5,500 | 7,000 | 9,000 | 11,500 | 14,000 |
| 4 | 18,000 | 23,000 | 29,000 | 36,000 | boss duel (R20) |

### 3.5 Economy (virtual currency, never real money)
- When you win a round: **3 coins** (5 for a boss round), **+1 per unused shot** and **interest of +1 per 5 coins saved** (max +5).
- The **Golden** special ball and some amulets give extra coins.
- **Shop** between rounds: 2 special balls and 1 amulet (from those you've unlocked). Rerolling the shop costs 2 coins, +1 each time it's repeated.
- **Prices** by rarity: common 3, rare 5, epic 8 and legendary 12.
- **Cards:** after each round you **choose 1 of 3** for free. ⚠️ This expands the sponsor's "suggested card": choosing is more fun. You can hold at most 2 cards, and they're activated before a shot.
- **Amulets:** at most 3 equipped. Each is permanently unlocked by completing an achievement (for example, "Get a triple"). Once unlocked, it can appear in the shop in future runs.
- When a run ends (won or lost), that run's coins are lost, but you earn permanent **Chips**: 1 per round cleared, +5 per boss defeated and +10 for winning the run.
- **Chips** are kept forever (and on the server if you have an account: FR-18). They're spent on cosmetics (cloths, balls, cues) or to unlock an amulet directly. This meets the "keep coins" requirement without breaking the balance of each run.

### 3.6 Bosses
| Round | Boss | Effect |
|---|---|---|
| 5 | **The Guardian** | Two pockets blocked (chosen randomly, seeded) |
| 10 | **The Banker** (duel) | You alternate turns on the same table; each has 6 shots. You win if you beat its score. The CPU uses no abilities. |
| 15 | **Blackout** | No aiming guide, whatever the difficulty |
| 20 | **Chaos** (duel) | Like the Banker, but the CPU is on hard and has 1 amulet |

Alternative bosses to rotate in future extensions: Labyrinth, Mirror, Nullifier and Perfectionist.

## 4. Duel mode (against the CPU)
- **8-ball (American):** the first player to pot legally takes solids or stripes. The 8 goes in last. Potting the 8 early, or together with the cue ball, loses the game.
- **9-ball (Classic):** you must hit the lowest-numbered ball first. Whoever legally pots the 9 wins.
- You keep your turn when you pot legally. After a foul, the opponent gets ball in hand.
- "**Chaos Duel**" option: score and combos are shown, and the highest score at the end of the game wins.
- "**Classic Duel**" option: no scoring, traditional rules as above.

## 5. Difficulty (aids)
| Level | Guide |
|---|---|
| Easy | Cue-ball direction and its first bounce, plus the object ball's exit direction |
| Normal | Cue-ball direction up to first contact only |
| Hard | None |

The CPU level (easy, normal or hard) is chosen **separately** in Duel. Records are kept separately per difficulty.

## 6. Slow motion and feedback
| Event | Speed | Feedback |
|---|---|---|
| 1 ball | 1× | Short sound and floating number |
| Double | 0.5× | Pitch rise, gentle zoom |
| Triple | 0.3× | Trails and particles |
| 4 or more | 0.2× | Cinematic camera |
| Last ball on the table | 0.2× | Confetti |
| Chaos Clear | 0.1× | Confetti, fanfare and WIN screen |
| "Close!" (ball hits the jaws and stays out) | — | "Close!" text and metallic rattle sound |

- The slowdown only covers the window close to the drop, at most 1.5 s of real time.
- Each streak ball sounds **one semitone higher** (pentatonic arpeggio).
- Everything can be turned off in Settings, and the game respects `prefers-reduced-motion`.

## 7. Starting catalogue

### Special balls (replace a numbered ball for the round and keep its number)
| Ball | Rarity | Effect |
|---|---|---|
| Bounce | Common | If it drops after 2 or more cushions, its points are ×2 |
| Golden | Common | +3 coins when potted |
| Time | Rare | +1 shot when potted |
| Explosive | Rare | When it drops, pushes balls within 30 cm |
| Frozen | Rare | Balls it hits lose 50% of their speed |
| Ghost | Epic | Passes through its first collision with another ball |
| Rainbow | Epic | ×3 to the shot in which it drops |
| Mystery | Legendary | Copies a random effect (seeded) at the start of the round |

### Amulets (passive)
| Amulet | Effect | Unlocked by… |
|---|---|---|
| Clover | 10% chance of ×2 on the shot | Winning 1 run (or reaching R5) |
| Burning Streak | +0.1 to the order factor per consecutive successful shot | A streak of 5 |
| Ancient Coin | +25% coins per round | Holding 30 coins |
| Crown | The last ball on the table scores ×2 | 10 Re-racks |
| Clock | +2 shots in boss rounds | Beating the Banker |
| Diamond | Cushions worth 50 instead of 25 | Potting after 3 cushions |
| Shield | Cancels the first foul of each round | 20 fouls (as consolation) |
| Bullseye | +100 if the ball drops without touching any cushion | 25 direct pots |
| Magnet | Pockets 10% larger | A triple |
| Infinity | Streak of +0.4 instead of +0.2 | Winning on Hard |

### Cards (active, single use)
| Card | Effect |
|---|---|
| Second Chance | Undoes the last shot (table, points, streak and coins) |
| Giant Pocket | Pockets 50% larger for 3 shots |
| Gold Rush | The next successful shot gives ×3 coins |
| Turbo Streak | The next streak continuation is worth +0.6 |
| Extra Shot | +1 shot this round |
| Ball in Hand | Place the cue ball wherever you like |

## 8. Seeds and reproducibility
All randomness (shop, cards, bosses, Clover, Mystery) uses a **seeded RNG per run**. With the same seed, the same engine version and the same inputs, you get the same result in the same browser.
