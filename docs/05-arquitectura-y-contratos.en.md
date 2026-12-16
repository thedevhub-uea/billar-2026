# Architecture and contracts

## 1. Repository structure (monorepo)
```text
pocket-chaos/
  src/
    ignite/       # IGNITE: physics and 3D graphics in use, self-contained and reusable
    adapters/ignite/  # Connects IGNITE to the game ports (the only place that knows both)
    engine/       # State machine, loop, event bus, ports and mocks (pure TS)
    storage/      # Local saving (localStorage today, swappable for IndexedDB), migrations and autosave
    api/          # HTTP client and sync
    debug/        # Temporary development panel and graphics demo
    physics/  render/  cameras/  input/   # Group 1 and 2 proposals, not connected to the game yet
    rules/  scoring/  run/  abilities/  ai/  effects/  audio/  ui/   # Pending: mocks today
    app.ts  main.ts   # Composition root and entry point
  shared/         # Shared types and contracts
  backend/        # Django (H7)
  docs/  .github/workflows/
```
Rule: anything marked **pure TS** (`shared`, `physics`, `engine` and the pending folders) may not import DOM, React or Three.js (enforced by the `no-restricted-imports` lint rule). `src/ignite` may not import anything from the game, and its simulation (`ignite/sim`) may not use the DOM either, though it may use Three.js maths.

## 2. Flow
```mermaid
flowchart LR
  Input --> Engine
  Engine -->|ShotInput| Physics
  Physics -->|PhysicsEvent[]| Rules
  Physics -->|PhysicsEvent[]| Scoring
  Rules --> Engine
  Scoring --> Run
  Engine --> Bus[Event bus]
  Bus --> Render & Audio & FX & UI
  AI[CPU Worker] -->|uses| Physics & Rules & Scoring
```

## 3. Contracts (`shared/`) — version 0, frozen by the [infrastructure](../tareas/05-infraestructura.en.md) task
```ts
type BallId = number;            // 0 = cue ball, 1..15
interface Vec2 { x: number; z: number }
interface BallState {
  id: BallId; pos: Vec2;
  v: Vec2;        // linear velocity (m/s)
  r: Vec2;        // "rolling velocity" (spin) (m/s)
  sw: number;     // side spin (rad/s)
  potted: boolean; special?: SpecialBallId;
}
interface TableGeometry { width: number; height: number; ballRadius: number;
  cushions: Polyline[]; pockets: { center: Vec2; radius: number }[] }
interface PhysicsState { tick: number; balls: BallState[]; table: TableGeometry; engineVersion: string }
interface ShotInput { angle: number; power: number; spin: { x: number; y: number }; cuePos?: Vec2 }

type PhysicsEvent =
 | { tick: number; type: 'ball_collision'; a: BallId; b: BallId; speed: number }
 | { tick: number; type: 'cushion_hit'; ball: BallId; speed: number }
 | { tick: number; type: 'ball_potted'; ball: BallId; pocket: number }
 | { tick: number; type: 'pocket_rattle'; ball: BallId; pocket: number }
 | { tick: number; type: 'shot_ended' };

interface ShotResult { events: PhysicsEvent[]; finalState: PhysicsState }
interface RuleResult { foul: FoulType | null; keepsTurn: boolean; winner?: 'player'|'cpu'; ballInHand: boolean }
interface ScoreBreakdown { perBall: { ball: BallId; base: number; cushions: number; orderFactor: number }[];
  simultaneous: number; abilityMultipliers: { source: string; value: number }[];
  chaosClear: boolean; total: number }
interface RunState { seed: string; round: number; shotsLeft: number; score: number; target: number;
  coins: number; streak: { last: BallId | null; k: number }; amulets: AmuletId[]; cards: CardId[];
  rackSpecials: Record<BallId, SpecialBallId> }
interface SaveEnvelope { schemaVersion: number; engineVersion: string; revision: number; data: unknown }
```

## 4. Bus events (for render, audio, FX and UI)
`shot_started`, `ball_collision`, `cushion_hit`, `ball_potted`, `pocket_rattle`, `shot_ended`, `score_computed(ScoreBreakdown)`, `streak_changed`, `combo_detected(n)`, `chaos_clear`, `table_cleared`, `round_won`, `round_lost`, `foul(type)`, `slowmo(start|end, factor)`, `coins_changed`.

## 5. State machine
`menu → round_intro → placing → aiming → charging → simulating → playback → evaluating → (aiming | cpu_turn | round_end) → reward(cards) → shop → round_intro`

`simulating` computes the whole shot instantly on a copy of the state. `playback` replays it using the slow-motion time scale. This lets slow motion start early without changing the result.

## 6. Physics (technical summary)
The physics in use is [IGNITE](../src/ignite/README.md), connected through `src/adapters/ignite/game-physics.ts`. IGNITE simulates at 480 Hz and the adapter emits events at 120 Hz. What follows describes the original design from group 1.

Works on the XZ plane in metres. Uses a fixed 1/120 s step, with adaptive sub-steps so no ball moves more than 0.1R per sub-step (minimum 4). The ball model is v/r/sw. Starting restitution: 0.95 ball–ball and 0.78 ball–cushion. Cushions are polylines with rounded ends; pockets are circles. Details are in the technical study ([estudio-tecnico-billar-3d.md](estudio-tecnico-billar-3d.md), in Spanish).

## 7. API (H7) — draft
`POST /api/v1/auth/login|logout|register`, `GET /api/v1/profile`, `POST /api/v1/runs`, `POST /api/v1/runs/{id}/finish` (with shot log), `GET /api/v1/unlocks`, `POST /api/v1/sync`. The server calculates the balance from a *ledger*; it never accepts a balance sent by the client.
