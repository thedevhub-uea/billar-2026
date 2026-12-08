## 🖼️ Group 2 — Graphics, Cameras and Shot Control

## 📋 Overview

This group of **second-year students** is in charge of everything the player sees on the table and how they interact with it. It draws the table and balls in a modern arcade style, sets up the game's two views and builds the system for aiming and shooting.

It also covers the slow motion that kicks in on big combos.

## 🎯 Goal

Build a good-looking, clear table that runs smoothly on the classroom computers, with 2D and 3D views, comfortable and precise aiming, and combos you live in slow motion.

## ⚙️ How It Works

### Table Scene

The scene shows the table, cushions, pockets and balls, and updates each ball with the position the physics gives it at every moment.

### 2D and 3D Views

The player can see the table from above (2D) or in perspective (3D) and switch views at any time with the V key, without losing the game.

### Aiming and Shooting

The player aims with the mouse, holds the click to charge power and releases to shoot. With the right click they choose where to strike the cue ball to add spin. Depending on the difficulty, guides show where the balls will go.

### Slow Motion

When a shot is about to end in a big combo, the game anticipates the moment the balls drop, slows the action down and moves the camera like in a film.

### Links with Other Groups

- Receives from **Group 1** where each ball is.
- Receives from **Group 7** the visual identity, ball textures and celebration effects.
- Tells **Group 7** when slow motion starts so sound and confetti stay in sync.

## 📌 Technical Requirements

- Implement rendering with Three.js
- Keep drawing separate from physics: the graphics only read positions, never change them
- Handle mouse and keyboard input to aim, charge power, choose spin and shoot
- Adapt graphics quality to the computer to keep the game smooth

## 💡 Suggestions

- Use a single scene with two cameras (orthographic for 2D and perspective for 3D)
- Use classes such as `TableRenderer`, `CameraController` and `ShotInput`
- Start with plain-coloured balls and add Group 7's textures when they're ready
- Test on the slowest classroom computers from the start, not at the end

## ✅ Acceptance Criteria

- [ ] The table looks equally clear in 2D and 3D
- [ ] Switching views is instant and doesn't affect the game
- [ ] The game runs smoothly on the classroom computers
- [ ] A new player knows how to aim and shoot without explanation
- [ ] Each ball's number is always readable
