# Arquitectura / Architecture

```mermaid
flowchart TD
  Labs --> Game[SDK game]
  Labs --> SDK[SDK root]
  Game --> Graphics[graphics]
  Game --> Physics[physics]
  Assets --> Graphics
  Graphics --> Runtime
  Physics --> Runtime
  Physics --> Rapier
  SDK --> Runtime
  SDK --> Fields
  SDK --> Entities
  WebGPU --> Three
  Graphics --> Three
  Pocket[adapters/ignite] --> Sandbox
  Pocket --> Billiards[sim and view]
  Sandbox --> Billiards
  Billiards --> RNG[SDK random]
```

ES · Cada Stage controla su canvas, reloj, listeners y cierre. El reloj no abre DOM ni carga Rapier. Los sistemas siguen el orden de registro dentro de cada fase. Cada fotograma toma entrada, ejecuta pares fixed/physics y continúa con gameplay, animation, late, render y maintenance. La interpolación usa el residuo del acumulador y dos estados. El límite de seis pasos descarta tiempo de reloj y lo registra. En reproducción avanza por ticks conocidos.
EN · A Stage owns its canvas, clock, listeners and teardown. Runtime is usable without a DOM or Rapier. Registration order is stable. Input runs once, fixed/physics run in pairs, then gameplay, animation, late, render and maintenance. Interpolation blends the last two states using the accumulator remainder. Six steps cap catch-up and dropped time is counted. Replay by advancing exact ticks.

ES · `src/engine` mantiene puertos y reglas de Pocket Chaos. Los adaptadores inyectan efectos, la simulación especializada mantiene el contacto con el paño y el guardado no cambia. El paquete se construye solo desde sdk/. Las entradas se comprueban con TypeScript y el grafo de importaciones de lint. Las demos solo acceden a entradas públicas.
EN · Pocket Chaos retains its ports and rules. Its adapters inject feedback. Specialized cloth contact and save versions are preserved. Only sdk/ is packaged. TypeScript, import graph checks and independently built consumers guard boundaries.

[ADR](adr/001-boundaries.md) · [API](API_REFERENCE.md) · [Baseline graph](audit/dependency-map.md)
