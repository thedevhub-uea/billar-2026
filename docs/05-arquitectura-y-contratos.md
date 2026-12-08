# Arquitectura y contratos

## 1. Estructura del repositorio (monorepo)
```text
pocket-chaos/
  apps/web/src/
    physics/      # Estado, integrador, colisiones (TS puro)
    rules/        # Bola 8, bola 9, faltas (TS puro)
    scoring/      # Racha, multiplicadores, Chaos Clear (TS puro)
    run/          # Rondas, economía, tienda, RNG (TS puro)
    abilities/    # Bolas especiales, amuletos, cartas (TS puro)
    ai/           # CPU (Worker)
    engine/       # Máquina de estados, bucle, bus de eventos
    render/       # Three.js: escena, mesa, bolas, materiales
    cameras/  input/  effects/  audio/
    storage/      # IndexedDB / Dexie
    api/          # Cliente HTTP (H7)
    ui/           # React: menús, HUD, tienda, ajustes
  packages/shared/ # Tipos y contratos compartidos
  backend/         # Django (H7)
  docs/  .github/workflows/
```
Regla: lo marcado como **TS puro** no puede importar DOM, React ni Three.js (lo controla la regla de lint `no-restricted-imports`).

## 2. Flujo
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
  AI[Worker CPU] -->|usa| Physics & Rules & Scoring
```

## 3. Contratos (`packages/shared`) — versión 0, la congela la tarea de [infraestructura](../tareas/05-infraestructura.md)
```ts
type BallId = number;            // 0 = blanca, 1..15
interface Vec2 { x: number; z: number }
interface BallState {
  id: BallId; pos: Vec2;
  v: Vec2;        // velocidad lineal (m/s)
  r: Vec2;        // "velocidad de rodadura" (spin) (m/s)
  sw: number;     // efecto lateral (rad/s)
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

## 4. Eventos del bus (para render, audio, FX y UI)
`shot_started`, `ball_collision`, `cushion_hit`, `ball_potted`, `pocket_rattle`, `shot_ended`, `score_computed(ScoreBreakdown)`, `streak_changed`, `combo_detected(n)`, `chaos_clear`, `table_cleared`, `round_won`, `round_lost`, `foul(type)`, `slowmo(start|end, factor)`, `coins_changed`.

## 5. Máquina de estados
`menu → round_intro → placing → aiming → charging → simulating → playback → evaluating → (aiming | cpu_turn | round_end) → reward(cartas) → shop → round_intro`

`simulating` calcula el tiro entero en el momento sobre una copia del estado. `playback` lo reproduce con la escala de tiempo de la cámara lenta. Así la cámara lenta puede anticiparse sin cambiar el resultado.

## 6. Física (resumen técnico)
Trabaja en el plano XZ y en metros. Usa paso fijo de 1/120 s, con subpasos adaptativos para que ninguna bola se desplace más de 0,1R por subpaso (como mínimo 4). El modelo de bola es v/r/sw. Restituciones iniciales: 0,95 entre bolas y 0,78 contra banda. Las bandas son polilíneas con puntas redondeadas y las troneras, círculos. El detalle está en el estudio técnico ([estudio-tecnico-billar-3d.md](estudio-tecnico-billar-3d.md)).

## 7. API (H7) — borrador
`POST /api/v1/auth/login|logout|register`, `GET /api/v1/profile`, `POST /api/v1/runs`, `POST /api/v1/runs/{id}/finish` (con registro de tiros), `GET /api/v1/unlocks`, `POST /api/v1/sync`. El servidor calcula el saldo a partir de un *ledger*; nunca acepta un saldo enviado por el cliente.
