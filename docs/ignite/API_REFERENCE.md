# API · 0.1.0-alpha.4

## 2026-12-21 · [Pocket Chaos · Entrega web y servicio](programs/pocket-chaos-production-readiness/ARCHITECTURE.md)

ES · SessionOptions admite identify, closed y estado terminal opcional en commit. El juego aporta reglas y solver. El cliente de producto negocia protocolo 2, almacenamiento del servicio 2 y SDK 0.1.0-alpha.4.

EN · SessionOptions accepts identify, closed and optional terminal state on commit. Games provide rules and solver. The product checks protocol 2, service schema 2 and SDK 0.1.0-alpha.4.

### Histórico / Historical

## 2026-12-20 · [Pocket Chaos · alpha.4](programs/pocket-chaos-multiplayer-stability/ARCHITECTURE.md)

ES · La entrada opcional `@ignite/sdk/sessions` exporta SessionAuthority, SessionMessage, StoredRoom, SessionOptions y TurnAdapter. Usar `receive`, `disconnect`, `step`, `restore` y `dispose` desde el host. La capa de transporte debe proporcionar Connection, un decodificador cerrado, autorización, tokens y un reloj. El adaptador resuelve las acciones sin modificar la base. El predicado opcional canAct descarta comandos sin consumir recursos de la sala. Mantener la validación completa en resolve. Si ofrece delta, cada conexión puede solicitarlo al identificarse. Sectors acepta un quinto argumento para el límite blando en ms. Profiler.latest consulta la última muestra.

EN · Optional `@ignite/sdk/sessions` exposes the turn authority and adapter contracts. Supply strict decoding, authorization, tokens, a clock and connection handles. Drive receive, disconnect, step, restore and dispose from the host. Preserve the baseline on resolution. Optional canAct rejects commands before spending room capacity. Keep full validation in resolve. Peers opt into adapter deltas during login. Sectors accepts a fifth argument for a soft time budget in ms. Profiler.latest reads the last sample.

## 2026-12-20 · [Nexus · alpha.3](programs/rendering-multiplayer-performance/ARCHITECTURE.md)

ES · Se añaden `@ignite/sdk/rendering`, `performance`, `gpu`, `network` y `authority` como subrutas opcionales. Se conservan las entradas anteriores.

EN · New optional SDK entries cover rendering, performance, raw WebGL2 probes, network and authority. Existing entry points remain available.

## Presentación / Presentation

ES · Alpha.2 mantiene las rutas y firmas anteriores. El reloj lo aporta el consumidor. Los clips son intervalos semiabiertos y gana la prioridad mayor. Una muestra no ejecuta callbacks. Cancela al cambiar de escena y libera el mezclador al cerrar. [Uso real y límites](../club/README.md).

EN · Alpha.2 retains the previous entries and signatures. Supply a clock in consistent units. Highest priority wins on half-open intervals. Sampling has no side effects. Cancel on scene changes and dispose the mixer on shutdown.

| API | Función / Use | Pruebas / Tests |
|---|---|---|
| Director.add, sample, cancel | Planos o avisos / Camera or overlay cues | [Vitest](../../tests/ignite/presentation.test.ts) |
| EffectsBudget.sample, allowance | Ajustar adornos por p95 / Adapt decoration to p95 | Same suite |
| CosmeticPool.add, remove, clear | Expulsión FIFO por grupo / FIFO per container, consumer owns bodies | [Integration](../../tests/adapters/director.test.ts) |
| ease, countTo, screenAnchor | Marcador y etiquetas / Score and world labels, null offscreen | Vitest |
| MusicClock.update, state | Programación por compases en segundos / Bar-aligned audio in seconds | Vitest |
| AudioMixer.bus, duck, tone | Buses por nombre, at en segundos de AudioContext / Named buses, at in AudioContext seconds | Browser smoke, no peak measurement |

```js
import { Director, MusicClock, EffectsBudget, countTo } from '@ignite/sdk'
const camera = new Director()
camera.add({id:'arrival', start:0, end:2, priority:2, data:'bridge'})
const frame = camera.sample(1)
console.info(frame.data, countTo(0, 100, frame.progress))
const budget = new EffectsBudget()
for (let i=0; i<90; i++) budget.sample(28)
console.info(budget.allowance(60))
const music = new MusicClock('ambient', 92)
music.update(0, (state, step, time) => console.info(state, step, time))
camera.cancel()
```

ES · Paquete privado. Las firmas exactas están en .ignite/sdk/*.d.ts tras `pnpm build:sdk`. Metros, kg, segundos, radianes y eje Y hacia arriba.
EN · Private package. Build declarations locally for exact signatures. Use metres, kg, seconds and radians with Y up.

|Entrada / Entry|Contrato / Contract|Coste y cierre / Cost and teardown|
|---|---|---|
|@ignite/sdk|Runtime(dt,maxSteps), Events, Lifetime, Resources, random, Entities, math, Actions, Sectors, Water, Terrain, Particles, route, Replica, AudioMixer, InputLink|O(active systems) per phase. Dispose lifetimes in reverse. Queries walk visible hierarchy. Leases release once.|
|@ignite/sdk/graphics|Stage, profiles, material, grid, Animator, Resolution, adaptive, disposeTree, Three|One scene pass by default. Stage owns the scene. Drop private targets with own.|
|@ignite/sdk/physics|PhysicsWorld.create, add, ray, sweep, contacts, snapshot, buoyancy, Character, Vehicle, Rapier|Async WASM. Free controllers before their world. Raw handles are local to a world.|
|@ignite/sdk/game|PhysicsScene.create(stage), block, bind|Captured transforms per binding. Call remove or unbind before manual body deletion.|
|@ignite/sdk/assets|models(maxBytes), acquire(key), value, release|Trusted same-origin self-contained GLB, 32 MiB transfer limit. Release leases after removing objects.|
|@ignite/sdk/webgpu|createRenderer(canvas,backend), integrate(particles,dt,backend)|Experimental. Explicit gpu throws on failure. Auto can fall back. Dispose renderer. Readback creates a temporary device.|

ES · Los plugins reciben Runtime y devuelven limpieza opcional. `on` y `after` devuelven funciones de cancelación. Los errores de sistemas pausan la instancia, emiten errors y se propagan. No reentrar en advance. Destruir dos veces un Lifetime es seguro. El caché deduplica por clave y aborta al soltar la última referencia. Un rechazo permite reintento.
EN · Plugins receive Runtime and may return cleanup. Cancel on/after using their returned functions. A system error pauses that instance, emits errors and propagates. Reentrant advance is rejected. Lifetime disposal is idempotent. Assets deduplicate by key, abort on last release and can retry after rejection. Prefab snapshots contain component data, tags and local position only.
