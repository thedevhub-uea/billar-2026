## 🎱 Group 1 — Ball, Cushion and Pocket Physics

## 📋 Overview

This group of **second-year students** is in charge of the heart of the game: how the balls move and collide. If the shot doesn't feel like real pool, nothing else will work.

The work covers how the balls move across the table, cue-ball spin, ball-to-ball collisions, cushion rebounds and balls dropping into the pockets.

## 🎯 Goal

Build a physics engine that makes the balls roll, slow down, rebound and drop into the pockets in a believable way, and that always gives the same result for the same shot.

## ⚙️ How It Works

### Ball Movement

When struck, the ball first slides, then rolls and gradually slows down until it stops. The calculation runs at a fixed rate (for example, 120 times per second) so the result doesn't depend on whether the computer is fast or slow.

### Cue-Ball Spin

Depending on where the cue ball is struck, it comes back (draw), keeps going after the collision (follow) or opens up when it bounces off the cushion (side).

### Collisions, Cushions and Pockets

Balls collide with each other and with the cushions without ever passing through. The pockets detect when a ball drops and when it stays on the edge, so the game can celebrate the "close!".

### Shot Log

Each shot is calculated in full until all the balls stop, and everything that happens along the way is logged: which balls collided, how many cushions each one touched and which ones were potted.

### Links with Other Groups

- Gives **Group 2** the ball positions to draw them.
- Gives **Group 3** the log of each shot, for scoring and for the CPU.
- Agrees with **Group 4** how special balls affect the physics.

## 📌 Technical Requirements

- Implement the physics without depending on the graphics or the browser, because the CPU will use it to simulate thousands of shots without drawing anything
- Use a fixed time step so the simulation is deterministic
- Provide a way to take a shot by giving direction, power and contact point
- Handle edge cases: balls touching at the start, very hard shots or simultaneous collisions

## 💡 Suggestions

- Start from the model explained in the technical study in the documentation folder, then improve it or propose another
- Use methods such as `simulateShot()`, `step()` and `resolveCollision()`
- Build a very simple debug viewer to watch the balls move without waiting for the 3D graphics
- Create a set of test shots and run thousands of random shots to catch bugs
- Ask the AI to derive the equations and check them with a worked example by hand

## ✅ Acceptance Criteria

- [ ] Balls never pass through each other or through the cushions
- [ ] The same shot always gives the same result
- [ ] Draw, follow and side spin work in a recognisable way
- [ ] Ten thousand random shots finish without any ball flying off
- [ ] All test shots pass
