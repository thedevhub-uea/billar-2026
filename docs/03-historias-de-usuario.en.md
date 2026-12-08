# User stories (US)

Format: *As a [role] I want [action] so that [benefit].* Each story has acceptance criteria written as Given / When / Then.

## Epic E1 · Shooting (H2)

**US-01 Aim and shoot.** As a player I want to aim with the mouse and release to shoot, so that I can control the shot precisely.
- Given the balls are still, when I move the mouse, then the cue rotates around the cue ball.
- When I hold the button, then power charges and is shown on a bar. When I release, then the cue ball leaves with that power.
- Given there are balls moving, then I can't shoot again.

**US-02 Spin.** As an advanced player I want to choose where I strike the cue ball (draw, follow and side spin), so that I can position it for the next shot.
- There is a circular contact-point selector. With draw, the cue ball comes back after a head-on hit.

**US-03 Switch view.** As a player I want to toggle between 2D and 3D view with a key, so that I can choose how I see the table.
- Switching view doesn't change the table state, the score or the turn.

**US-04 Guides by difficulty.** As a beginner I want to see where the cue ball is going, so that I can learn to aim.
- On Easy, direction and first bounce are shown; on Normal, direction only; on Hard, nothing.

**US-05 Ball in hand.** As a player I want to place the cue ball after a foul (mine or the opponent's), so that I get an advantage.
- It can't be placed on top of another ball or off the cloth.

## Epic E2 · Believable physics (H1)

**US-06 Realistic collisions.** As a player I want balls to collide, roll and bounce naturally, so that my skill matters.
- Balls never pass through each other or through cushions, even at maximum power.

**US-07 Pockets.** As a player I want balls to drop or rattle in the jaws believably, so that close shots are exciting.

## Epic E3 · Scoring and combos (H4)

**US-08 Points per ball, cushions and order.** As a player I want to earn more with cushions and by following numeric order, so that I have a reason to take risks.
- Given the sequence 1,2,4,5,6, then the factors are 1.0 / 1.2 / 1.0 / 1.2 / 1.4.
- A ball that touches 2 cushions and drops scores 150 × factor. One that touches 2 cushions and doesn't drop scores 0.

**US-09 Multi-ball multiplier.** As a player I want potting several balls in one shot to multiply the points, so that I go for doubles and triples.
- 2 balls, ×2; 3, ×3. The HUD shows "points × multi = total".

**US-10 Chaos Clear.** As a player I want to win outright if I pot all remaining balls (at least 3) in one shot, so that I get an epic moment.

**US-11 Slow motion.** As a player I want combos shown in slow motion, so that I can enjoy the play.
- The slowdown starts before the drop and returns smoothly to normal speed. The shot result is identical with or without slow motion.

**US-12 Sound.** As a player I want a satisfying sound when potting that rises in pitch with the streak, so that I feel my progress.

**US-13 Confetti.** As a player I want confetti when I clear the table, so that I can celebrate.

## Epic E4 · Roguelike run (H5–H6)

**US-14 Round with a target.** As a player I want a round with a points target and limited shots, so that I have a clear challenge.
- Reaching the target wins the round. Running out of shots without reaching it ends the run. If the table is cleared and shots remain, there's a Re-rack.

**US-15 Shop.** As a player I want to spend coins on special balls and amulets, so that I can build my strategy.
- I can't buy without enough balance. Rerolling gets more expensive each time.

**US-16 Unlockable amulets.** As a regular player I want to unlock amulets by completing challenges, so that I have long-term goals.

**US-17 Choose a card.** As a player I want to choose 1 of 3 cards at the end of each round, so that I can adapt my run.

**US-18 Bosses.** As a player I want boss rounds with special rules, so that the run has tension peaks.

**US-19 Run summary.** As a player I want to see my stats at the end (best shot, max streak, coins), so that I can show off and improve.

## Epic E5 · Duel against the CPU (H3, H6)

**US-20 Duel.** As a player I want to play 8-ball or 9-ball against a 3-level CPU, so that I can practise traditional pool.
- The CPU shoots on its own without freezing the screen and makes more mistakes on Easy.

**US-21 Choose table.** As a player I want to choose between American and Classic.

## Epic E6 · Saving and accounts (H7)

**US-22 Continue.** As a player I want to close the browser and continue my run, so that I can play over several sessions.

**US-23 Play offline.** As a player I want to play without Internet.

**US-24 Account.** As a player I want to log in to recover my Chips and unlocks on another computer.

**US-25 Export.** As a player I want to export my save to a file.

## Epic E7 · Experience (H8)

**US-26 Tutorial.** As a new player I want a guided first round.

**US-27 Settings.** As a player I want to adjust volume, effects, slow motion and graphics quality.

**US-28 Accessibility.** As a motion-sensitive player I want to turn off intense effects without losing information.

## Administrator role

**US-29 Administration.** As the club administrator I want to view users and delete accounts from the Django admin, so that we comply with privacy rules.
