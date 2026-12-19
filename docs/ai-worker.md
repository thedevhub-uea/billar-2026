# CPU Worker

## Architecture

The main thread sends a typed `CpuWorkerRequest` with a request ID and a serializable `CpuDecisionContext`. The module Worker imports the local CPU planner, `createGameRules`, and the real IGNITE physics adapter. The planner generates geometric shot candidates, but only full `PhysicsPort.simulate` results are scored as simulated outcomes. Rules determines whether a result is foul-free.

Every decision is bounded by a 1.9 second default budget with a 2 second target. The client terminates the worker after completion, invalid response, worker error, message decode error, or timeout. It computes a candidate fallback through the real placement validator and labels it `executable`; this label does not claim that its simulated outcome is legal. If no target or physically placeable fallback exists, the worker client rejects with a controlled error.

Ball-in-hand searches candidate positions, calls `PhysicsPort.placeCueBall`, and only returns a place-and-shot action for a position accepted by that port. Difficulty uses a seeded PRNG for aim error. The perturbation changes the shot angle before physical simulation.

## Browser integration checks

Install the project's dependencies, then run:

```sh
pnpm test:browser
pnpm test:browser:production
```

The first command launches Vite development mode. The second builds a separate production bundle and serves it with Vite preview. Playwright verifies actual IGNITE/Three.js imports inside a browser Worker, at least one full physical candidate simulation, typed error responses for invalid messages, worker timeout/termination, executable fallback labeling and UI-thread heartbeat progress. Browser binaries must be installed with `pnpm exec playwright install chromium` if absent. On 2026-12-16 both modes passed all 3 tests.

## Live integration · 2026-12-19

The app and Worker pass the same explicit variant, style, rule state and seeded context. Nine-ball targets the lowest live object. Classic eight-ball targets the open table, the shooter's group or the eight. Chaos uses the shooter's own streak. See [measurements](duel/README.md) and [paired seeds](duel/league.csv). The 1.9 s client watchdog is a scheduling target. A suspended browser tab or a stalled event loop can delay timer delivery. Session invalidation is independent of that deadline.
