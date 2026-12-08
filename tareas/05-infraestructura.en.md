## 🛠️ Infrastructure, Game Engine and Saving

## 📋 Overview

This task prepares the foundation the rest of the game is built on and makes sure the game reaches the players. It has to be ready first, because everything else depends on it.

The work covers the repository and working rules, the shared types and events, the engine that runs the game, progress saving and publishing the game.

## 🎯 Goal

Make it possible for anyone to install the project in five minutes, for every part of the game to fit together smoothly, and for the game to save progress and be published by the end of the year.

## ⚙️ How It Works

### Repository and Rules

The repository has a clear structure, a README that explains how to install it and automatic checks that run the tests and the linter before any change is accepted into `main`.

### Shared Types and Events

The `shared/` folder defines the data the different parts of the game pass to each other (balls, shots, scores, powers) and the game events (ball potted, foul, end of round).

### Game Engine

The engine runs the main loop and decides what happens at each moment: aiming, simulating the shot, scoring, changing turn, opening the shop or ending the game. It's where every part of the game is connected.

### Saving and Accounts

The game is saved in the browser so it can be continued after reloading the page. Later on, a server with user accounts lets progress sync between computers.

## 📌 Technical Requirements

- Set up the project with Node.js, pnpm, tests and a linter
- Set up continuous integration so code with broken tests can't be pushed to `main`
- Implement local saving and the accounts backend with Django
- Handle old or corrupted saves without breaking the game
- Publish the game on the club server, installable as a web app (PWA)

## 💡 Suggestions

- Represent the game phases as a state machine
- Use classes such as `GameEngine`, `EventBus` and `SaveManager`
- Store a version number with each save so old data can be migrated
- Set aside time each week to help the rest of the team with installation questions

## ✅ Acceptance Criteria

- [ ] The project installs and runs by following only the README
- [ ] Code with broken tests can't be pushed to `main`
- [ ] Reloading the page continues the game where it was left
- [ ] Progress syncs between computers after logging in
- [ ] The game is published and reachable on the club server
