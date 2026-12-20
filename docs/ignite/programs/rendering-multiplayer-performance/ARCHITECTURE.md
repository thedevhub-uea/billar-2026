# Contratos del SDK / SDK contracts · alpha.3

```mermaid
flowchart LR
  A[Core runtime] --> B[Stage]
  B --> C[AdvancedRenderer]
  C --> D[RenderGraph]
  E[Profiler] -.-> A
  E -.-> D
  F[WorkerPool] --> G[VisualStream]
  G --> B
  H[Nexus] --> B
  H --> I[Session + Prediction]
  I <-->|v1 WebSocket| J[Node host + Authority]
  J <-->|seat + revision| K[Table worker]
  K --> L[GameEngine + rules + solver]
```

ES · Las flechas muestran flujo de datos. El núcleo no importa los consumidores. El paquete se genera en .ignite/sdk con declaraciones por subruta. La compilación de la mesa toma el adaptador del juego en el servidor, fuera del motor.

EN · Arrows show data flow. The core stays independent of consumers. Generation writes .ignite/sdk with per-entry declarations. The headless table build takes its adapter from the game, outside the engine.

## @ignite/sdk/rendering

```ts
import { Stage } from '@ignite/sdk/graphics'
import { AdvancedRenderer, presets } from '@ignite/sdk/rendering'
import { Profiler } from '@ignite/sdk/performance'

const stage = new Stage(document.querySelector('canvas')!, { shadow: 1024 })
const trace = new Profiler(300, { 'cpu.render': 4 })
trace.attach(stage)
const fx = new AdvancedRenderer(stage, { effects: presets.medium.effects }, trace)
stage.start()
// At a quality change
fx.configure({ effects: ['ao', 'bloom', 'fxaa'], radius: 1, bloom: 0.35 })
// At shutdown call stage.dispose()
```

ES · Stage.present reemplaza la pasada de escena de forma exclusiva y devuelve una función de restauración. compileGraph recorre las dependencias alcanzables de salida, ordena productores y rechaza ciclos. Cada Pass declara name, reads, draw(inputs), budget en ms y target salvo la pantalla. Surface define format, scale en (0,1], depth y persistent. RenderGraph.execute restaura destino y contadores. Libera el grafo con dispose antes de cambiar tamaño. AdvancedRenderer gestiona el ciclo y restaura la escena al cerrarse.

EN · Stage.present exclusively replaces the scene pass and returns a restore callback. compileGraph walks reachable dependencies backward from output, orders producers and rejects cycles. Pass defines name, reads, draw(inputs), budget in ms and a target except at the screen. Surface has format, scale in (0,1], depth and persistence. RenderGraph.execute restores the previous target and reset mode. Dispose before resizing. AdvancedRenderer handles this lifecycle and restores scene drawing on disposal.

| Orden / Order | Contrato y coste objetivo / Contract and budget (ms) |
| --- | --- |
| scene 7 | Color lineal RGBA16F con EXT_color_buffer_float o RGBA8 y profundidad. / Linear RGBA16F where available, RGBA8 otherwise, plus depth. |
| ao 1 + bilateral 0.6 | 12 muestras a media resolución, filtro de profundidad 3×3. / Half-resolution 12-tap depth AO and depth-aware upsampling. |
| ssr 2 | Hasta 24 pasos horizontales, conserva PBR si falla. / Up to 24 steps on near-horizontal receivers, PBR on miss. |
| highlights 0.6 + bloom 0.7 | Umbral 0,86 y dos ejes de 9 muestras. / Threshold 0.86 and separable nine taps per axis. |
| haze 1, focus 1 | Ocho pasos de densidad por altura, desenfoque dependiente de profundidad. / Eight height-density steps and depth-dependent defocus. |
| fxaa 1, sharpen 0.4 | Filtrado espacial y realce. / Spatial filtering and sharpening. |
| grain 0.25, vignette 0.25, fringe 0.25, outline 0.4 | Grano fijo, bordes y canales. / Fixed grain, borders and color channels. |
| output 0.5 | Una curva de salida y conversión a sRGB. / One display curve and sRGB conversion. |

ES · Orden fijo independiente del orden del array. Sin efectos se evita el grafo. maxBytes por defecto 256 MiB estima destinos y profundidad. Excluye PMREM, sombras y memoria interna del controlador. debugAO permite aislar AO. Los presets limitan DPR, sombra en píxeles, luces puntuales, partículas y efectos. Las opciones manuales crean una configuración personal.

EN · Effect order is canonical. Empty effects bypass the graph. The default 256 MiB maxBytes estimates targets and depth, excluding PMREM, shadows and driver storage. debugAO isolates AO. Presets cap DPR, shadow resolution, point lights, particles and effects. Manual controls customize them.

| Preset | DPR | Shadow | Lights | VFX | FX |
| --- | ---: | ---: | ---: | ---: | --- |
| Potato | 0.65 | 0 | 1 | 80 | — |
| Low | 0.85 | 512 | 2 | 160 | FXAA |
| Medium | 1 | 1024 | 4 | 500 | bloom + FXAA |
| High | 1.5 | 2048 | 6 | 1000 | Medium + AO |
| Ultra | 2 | 2048 | 8 | 2000 | High + haze |
| Extreme | 2 | 4096 | 12 | 4000 | Ultra + SSR + sharpen |

ES · Materiales físicos de Three, vidrio transmisivo, tela con brillo y metal pulido. Iluminación hemisférica, sol PCF con mapa invalidado al cambiar sectores, focos, emisivos y entorno PMREM. IrradianceField mezcla hasta 128 muestras SH con radio y posición por observador. sample actualiza tras 5 cm o al forzarlo. LocalReflection.capture toma seis caras al invalidar, oculta receptores durante la captura y admite tamaños 64–512 en potencias de dos. Reflector ofrece el plano opcional. Texturas de color sRGB, cálculos en lineal según la [guía de Three](https://threejs.org/manual/en/color-management.html).

EN · Physical Three materials include transmitting glass, fabric sheen and polished metal. Hemisphere, cached PCF sun invalidated on sector changes, lamps, emissives and a PMREM environment light the scene. IrradianceField blends up to 128 positioned SH samples with a radius at one observer. sample updates after 5 cm or on force. LocalReflection.capture captures six faces when dirty, hiding excluded receivers. Supported sizes are powers of two from 64 through 512. Reflector supplies the optional plane. Color textures use sRGB and shader work uses linear light.

## @ignite/sdk/performance

ES · Profiler(capacity, budgets) conserva hasta 128 series de 1–60.000 muestras. attach usa los tiempos del Runtime. record anota escalares finitos. measure envuelve trabajo síncrono. report devuelve percentiles de ventana, máximos y excesos acumulados desde clear. export admite csv y json. Los tiempos GPU requieren EXT_disjoint_timer_query_webgl2. Se descartan resultados disjuntos y solo se suman cuadros completos. El envío CPU y la ejecución GPU se solapan.

EN · Profiler retains up to 128 bounded series of 1–60,000 samples. attach subscribes to Runtime timings. record accepts finite scalars and measure wraps synchronous work. report returns window percentiles alongside cumulative maxima and overruns since clear. export supports csv and json. GPU queries need EXT_disjoint_timer_query_webgl2. Disjoint results are dropped and totals require complete frames. CPU submission and GPU execution overlap.

ES · WorkerPool(factory, concurrency, capacity, profiler) limita a 16 Workers y 4096 tareas totales. run admite prioridad, transferibles, señal y plazo en ms que incluye la cola. Protocolo {id,input} → {id,output} o {id,error}. La cancelación activa termina el Worker. VisualStream.update selecciona claves en orden de prioridad. commit(2,2) comprueba tiempo y número después de cada montaje indivisible. Cada montaje devuelve dispose. drop libera datos tardíos. En Aster hay 17 sectores, dos Workers, capacidad 24 y generación local de reserva.

EN · WorkerPool caps concurrency at 16 and total capacity at 4096. run accepts priority, transfers, AbortSignal and timeout including queue time. Active cancellation terminates the worker. Use the job envelope above. VisualStream.update takes ordered keys. commit(2,2) checks milliseconds and count after each indivisible mount. Return a disposable lease per mount and release late data with drop. Aster uses 17 sectors, two workers, capacity 24 and a synchronous generation fallback.

ES · highDetail aplica histéresis del 15 % en píxeles. QualityManager.sample usa el objetivo de 60 FPS por defecto. Tras 12 muestras malas baja un nivel según GPU, detalle, luces o partículas. Tras 180 buenas recupera un paso. Pausa 90 muestras por cambio, con niveles 0,5–1 y bloqueo por propiedad en locked. El ajuste es optativo y no toca simulación ni replicación.

EN · highDetail applies a 15% pixel hysteresis. QualityManager.sample defaults to 60 FPS. Twelve bad samples reduce a setting selected by GPU, detail, lights or particles. 180 good samples recover a step. Each change pauses decisions for 90 samples. Levels range from 0.5 to 1 with per-setting locks. This opt-in policy leaves simulation and replication unchanged.

## @ignite/sdk/network · @ignite/sdk/authority

```mermaid
sequenceDiagram
    participant C as Session
    participant S as Authority
    C->>S: hello(room, ticket?)
    S-->>C: welcome(id, seat, hz, tick, rotated ticket)
    S-->>C: snapshot(tick, ack, entities)
    C->>S: move(seq, x, z)
    S-->>C: delta(tick, base, ack, entities, removed)
    C->>S: ping(time)
    S-->>C: pong(time, tick)
    C->>S: leave
```

ES · encode y parseClient/parseServer usan v=1. Session.connect negocia sala pública, creación con secret o auto. ready permite marcar preparación. input predice localmente y action solicita un evento de juego. Session.sample presenta participantes remotos con retraso de 2–8 ticks según jitter. Prediction.apply exige una base válida, actualiza altas y bajas, retira entradas confirmadas y repite hasta 64 pendientes. Retiene 32 estados, interpola ángulo por arco corto, limita extrapolación a dos ticks y evita interpolar saltos mayores de cinco unidades. dispose(true) abandona la plaza.

EN · encode and parseClient/parseServer use v=1. Session.connect negotiates public, secret-created or auto rooms. ready signals readiness. input predicts movement locally and action requests gameplay. Session.sample delays remote players by 2–8 ticks based on jitter. Prediction.apply requires a valid base, processes arrivals and removals, retires acknowledged inputs and replays up to 64 pending moves. It keeps 32 frames, uses shortest-arc angular interpolation, caps extrapolation at two ticks and skips interpolation for jumps over five units. dispose(true) leaves the seat.

ES · Authority recibe conexiones con send, close y buffered. El host llama receive, disconnect y step a 10, 20, 30 o 60 Hz. La frecuencia de replicación es independiente hasta el límite del servidor. Se emite una clave al entrar y al cruzar el segundo. InterestGrid indexa salas con más de 32 participantes, con margen de salida de dos unidades. TickHistory y rewind acotan consultas de posición de servidor. Checkpoint valida versión, migración y tamaño. El host aporta almacenamiento. Véanse [seguridad](SECURITY.md) y [ejemplos](README.md).

EN · Authority takes connections with send, close and buffered. Hosts call receive and disconnect, advancing step at 10, 20, 30 or 60 Hz. Replication frequency can run below tick rate. Send a keyframe on entry and every second. InterestGrid indexes rooms above 32 peers with two units of exit hysteresis. TickHistory and rewind bound server-side position queries. Checkpoint validates version, migration and size. The host supplies storage. See security and examples above.

## @ignite/sdk/gpu · WebGL 2 · experimental

ES · Subruta independiente, sin Three ni estado compartido con Stage. OcclusionBudget(gl, budget, lifetime) consulta como máximo budget volúmenes por cuadro y conserva hasta 128 consultas en vuelo. Tras dibujar profundidad opaca, test(revision, candidates) devuelve los IDs que se pueden omitir. Pasar identificadores únicos, prioridad y drawBounds que dibuje solo una envolvente conservadora con shader sin descarte. Invalidar al mover cámara, viewport, oclusores, objetos o estado de profundidad. Excluir la cámara dentro del volumen, recortes y geometría dinámica. No mezclar con otras consultas ni con la caché de estado de Three. Dos resultados negativos disponibles permiten ocultar. Expiración, duplicados y falta de profundidad mantienen la visibilidad. Llamar invalidate al perder contexto y dispose al terminar.

EN · Independent raw WebGL2 entry. After opaque depth, call OcclusionBudget.test(revision, candidates) for IDs to skip. The budget limits submissions per frame with 128 queries in flight at most. Supply unique IDs, priority and drawBounds drawing only conservative bounds with a non-discarding shader. Bump revision on any change to camera, viewport, occluders, objects or depth state. Exclude camera-inside, clipped and dynamic bounds. Avoid nesting queries or mixing with Three's state cache. Two available negative results allow a skip. Expiry, duplicate IDs and missing depth fail open. Invalidate on context loss and dispose at shutdown.

ES · uploadColorAtlas(gl, size, levels, anisotropy) exige color lineal opaco de confianza, tamaño cuadrado potencia de dos entre 4 y 4096 y niveles hasta 1×1. Cada nivel aporta rgba y opcionalmente bc1. Si S3TC o la cadena de bloques falta, se usa RGBA8. Usar estado de desempaquetado estándar. El llamante libera la textura con dispose y vuelve a subirla tras restauración. Evitar compresión con pérdida en datos de precisión.

EN · uploadColorAtlas requires trusted linear opaque color, square power-of-two dimensions 4–4096 and mips down to 1×1. Each level supplies rgba and optional bc1 arrays. Incomplete blocks or missing S3TC select RGBA8. Use standard pixel unpack state. The caller owns disposal and re-upload on restoration. Never apply lossy blocks to precision data. See [the executable example](../../../../scripts/ignite-gpu-test.mjs).
