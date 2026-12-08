## 🎱 Group 1 — Physics and Table
---
## 📋 Overview

A group of **second-year students**. It builds the heart of the game: how the balls move and collide. If the shot doesn't feel like real pool, nothing else will work. The group makes the balls roll, slow down, bounce off the cushions, drop into the pockets and respond to the spin put on the cue ball.

The physics must work on its own, without depending on the graphics, because the CPU and other systems will use it too.

## 🎯 Goal

Pool that feels real: precise shots, believable collisions, natural rebounds and exciting pockets, with the same shot always giving the same result.

## 🗺️ Roadmap

| Phase | Description | Status |
|-------|-------------|--------|
| 1 | Ball movement: sliding, rolling and slowing down | 📋 Todo |
| 2 | Cue-ball spin: draw, follow and side | 📋 Todo |
| 3 | Ball-to-ball collisions | 📋 Todo |
| 4 | Cushions and pockets (including the "close!") | 📋 Todo |
| 5 | A log of what happens in each shot (collisions, cushions, balls potted) | 📋 Todo |
| 6 | A set of test shots to catch errors | 📋 Todo |
| 7 | A simple viewer to watch the physics without graphics | 📋 Todo |

## 🤝 Working with Other Groups

- Gives **Group 2** the ball positions to draw them.
- Gives **Group 3** the log of what happened in each shot, for scoring and for the CPU.
- Agrees with **Group 4** how special balls will affect the physics.

## ✅ Acceptance Criteria

- [ ] Balls never pass through each other or through the cushions
- [ ] The same shot always gives the same result
- [ ] Draw and side spin work in a recognisable way
- [ ] All test shots pass
