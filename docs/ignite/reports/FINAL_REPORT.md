# IGNITE · Informe de entrega / Delivery report

2026-12-16 · `codex/ignite-general-purpose-engine` · base `5580c530a6e0906f4c7fca6dab4f354a1b59bbb0` · SDK privado / private SDK `0.1.0-alpha.1` · **PARTIAL**

## Decisión / Decision

ES · Probar el SDK en prototipos internos. Conservar Pocket Chaos en su solver actual y revisar por separado la integración con [PR 19](https://github.com/thedevhub-uea/billar-2026/pull/19). El nuevo paquete compone escenas 3D con o sin física. Ocho demos y seis consumidores lo utilizan. Sigue abierta la validación para producción. Ninguna de las 36 fases se declara completa en toda su extensión.

EN · Use this alpha for internal prototypes. Keep Pocket Chaos on its specialized solver. The original implementation centered on one table, with three outward imports in its application and no standalone SDK. This branch removes those dependencies and provides reusable rendering, physics and gameplay modules. Production approval, long-duration testing, cross-device budgets and substantial features remain open. No merge or public package release.

[Auditoría de partida / Baseline](../audit/00-baseline.md) · [Mapa / Map](../audit/dependency-map.md) · [Estado por fase / Status](../PROGRESS.md) · [Límites / Limits](../LIMITATIONS.md) · [Siguientes hitos / Gates](../ROADMAP.md)

## Probar / Try it

```sh
pnpm install --frozen-lockfile
pnpm labs
```

ES · Abre [la ciudad](http://localhost:5173/labs.html?demo=city) o usa el puerto mostrado por Vite. El selector da acceso al resto. Los botones permiten elegir idioma, perfil de calidad, ajuste automático, colisiones y sonido. Para Pocket Chaos usa `pnpm dev` y la raíz que indique Vite.
EN · Open labs.html on the reported port. Switch language with EN. The demo menu changes the query parameter. Start the existing game separately with pnpm dev. Each link below opens a real Chromium screenshot from the software run.

|Demo|Interacción verificada o disponible / Available interaction|
|---|---|
|[Open World](screenshots/chromium-city.png)|Camina, entra con E y conduce al aro. / Walk, enter with E, drive through the hoop and leave the car.|
|[Obby](screenshots/chromium-obby.png)|Avanza con W y salta con Espacio. R reaparece en el último control. / Reach checkpoints, jump with Space and respawn with R.|
|[Drive](screenshots/chromium-drive.png)|WASD, freno con Espacio y reinicio R. / Steer and brake around the track.|
|[Physics](screenshots/chromium-physics.png)|Espacio y A/D para medir cruces del sensor. / Change angle and launch a fast sphere through a sensor.|
|[Water](screenshots/chromium-water.png)|Mueve el casco y modifica el oleaje. / Drive the floating hull and adjust waves.|
|[Materials](screenshots/chromium-materials.png)|E selecciona un material. Modifica su rugosidad. / Compare 16 finishes and inspect bent blades.|
|[Adventure](screenshots/chromium-adventure.png)|Sigue el diamante y saluda con E. / Find the animated guide across the heightfield.|
|[VFX](screenshots/chromium-vfx.png)|Ajusta emisión y pulsa Espacio. / Adjust emission and trigger a burst.|

## Arquitectura y distribución / Architecture and distribution

```mermaid
flowchart LR
  Projects[Six projects] --> ESM[Private SDK exports]
  Labs[Eight labs] --> ESM
  ESM --> Runtime
  ESM --> Game[PhysicsScene]
  Game --> Stage
  Game --> World[PhysicsWorld]
  Stage --> Three[Three WebGL2]
  World --> Rapier[Rapier WASM]
  Adapter[Pocket Chaos adapter] --> Table[Table application]
  Table --> Solver[Specialized simulation]
  Solver --> RNG[Shared random sequence]
  Runtime --> RNG
```

ES · El reloj fijo limita la recuperación a seis pasos y cuenta el tiempo descartado. La capa de entidades reutiliza matrices y jerarquía de Three. Los campos y partículas usan memoria contigua. Cada Stage controla la vida del canvas, observadores y recursos. Las referencias a GLB se comparten por clave y se cancelan al soltar la última. Las extensiones registran sistemas y limpieza. Se prefirió una compilación ESM con varias entradas al coste de publicar un monorepo. La carga síncrona de sectores evita transferencias a workers, con riesgo de pausas en cambios grandes.

EN · Use the [public API](../API_REFERENCE.md) and [tutorials](../GETTING_STARTED.md). Build declarations and ESM via `pnpm build:sdk`. The root, graphics, assets, physics, game and webgpu exports live under @ignite/sdk. The game facade binds interpolated transforms. Raw Three and Rapier objects remain available. Materials and VFX avoid the physics chunk. The SDK build excludes the table and game. See [architecture](../ARCHITECTURE.md), [tradeoffs](../adr/001-boundaries.md), [research](../research/technology-review.md) and [migration](../MIGRATION_GUIDE.md).

ES · `pnpm templates` crea seis consumidores sin alias de código fuente. La primera escena ocupa 15 líneas TypeScript. La ciudad requiere 184 de escena y 453 incluyendo código común. La extracción de PhysicsScene elimina la repetición al enlazar cuerpos y transformaciones. Se verificó la instalación en carpetas separadas con caché preparada. Configurar el canvas, dependencias, recursos y cierre sigue a cargo del consumidor. La depuración muestra contadores y colisiones. No hay editor completo ni estudio de ahorro de horas.
EN · Type checking and building six local copies caught the need for a higher-level scene API. Each uses a local file dependency, Three and the physics peer. An initial offline install lacked registry metadata. All six built outside this repository after seeding the cache. [Build sizes](consumers.json) range from 4.89 to 4.94 MB of uncompressed JavaScript. [Startup](startup.json) ranged from 125.1 to 223.2 ms in one local observation per project. Vite warns about large chunks. Branch-specific generated artifacts stay out of version control.

## Física, agua y gráficos / Physics, water and graphics

ES · El backend opcional usa Rapier 0.21.0 WASM con su resolución de contactos y restricciones, cuerpos dinámicos, fijos y cinemáticos. La física general se prueba a 60 Hz. Hay consultas, sensores, CCD, instantáneas y acceso al mundo para articulaciones. Se conservaron el modelo de paño y el paso de 480 Hz del adaptador de billar. El adaptador inyecta la respuesta audiovisual en startSandbox. El generador mantiene la secuencia. No se modificaron reglas, contratos, versiones de guardado ni dist. La prueba de saque comprueba todos los eventos y el resultado serializado de un caso.

EN · [Backend selection](../research/physics-backend-evaluation.md) favored available controllers and a pinned browser build. Jolt, PhysX and Bullet were not benchmarked head-to-head. The capsule supports moving platforms, jump buffering and coyote time. Vehicles use four suspension rays and approximate grip. Same-runtime snapshots cover rigid body state. Replay needs matching versions, step sequence, inputs, seed and application state. Cross-platform bit identity is unverified. See [physics](../PHYSICS.md), [vehicles](../VEHICLES.md) and [numeric tolerances](../TESTING.md).

ES · [Agua](../FLUIDS.md) mueve volumen entre celdas mediante diferencias de altura, arrastre y subpasos adaptativos. Cuatro sondas estiman volumen desplazado. Las pruebas incluyen frente seco, conservación de volumen y calado. No se conserva el momento de un modelo hidráulico completo. Faltan caudal abierto, transporte de sedimentos y erosión. [Sierra Water](../research/sierra-water-analysis.md) se analizó estáticamente.
EN · WebGL 2 renders instanced geometry, heightfields, contact-driven fibers, point pools and animated meshes with ACES, PCF and optional studio lighting. Daylight changes sun and fog. Reflection comes from an environment map. No planar refraction or full post stack. The separate WebGPU renderer and WGSL integration passed a small hardware probe. The game demos still use WebGL 2. See [rendering](../RENDERING.md) and [materials](../MATERIALS.md).

## Resultados reproducibles / Reproducible results

ES · [Protocolo y tablas](../BENCHMARKS.md), [presupuestos](../PERFORMANCE.md), [base](baseline.json) y [CPU](cpu.json). i7-10700K, Windows 10.0.26340, Node 24.14.0. El saque pasó de 38,77 a 39,44 ms de mediana en 20 intentos por versión (+1,72 %). El SHA-256 completo se mantuvo. Mil cuerpos activos con contactos sencillos costaron 1,79 ms de mediana y 10.000 entidades con transformaciones 3,07 ms. Estos tiempos aislados no se suman para predecir FPS.

EN · On one RTX 3060 Ti at 1080p medium, Chromium ANGLE/D3D11 recorded 8,640 frame intervals in [60 seconds of travel](travel-2.json), 143.99 FPS near the presentation ceiling, 7.0 ms p95, 1,584.4 m of camera displacement, at most 108 bodies and 34 geometries. [Water timing](water-passes.json) isolated shadows and environment lighting. Median GPU time rose from 0.838 ms with both off to 2.552 ms with both on. Single-order sampling cannot isolate all driver variation.

ES · La agrupación redujo las llamadas de la vista inicial de ciudad de 719 a 140. En SwiftShader a 960×540 pasó de 12,50 a 11,22 FPS. No hay mejora demostrada de FPS con esa prueba. Faltan resultados en GPU integrada, móviles, Apple Silicon y perfiles superiores sostenidos. El coste de crear sectores, los paquetes de WASM y las sombras son prioridades de medición.

### Pruebas / Test runs

|Comando / Command|Resultado local / Local result|Alcance / Scope|
|---|---|---|
|pnpm coverage|161/161, 24 files|Vitest baseline 135. Statements 36.22% global, 51.99% SDK. Lines 36.46% global, 54.09% SDK. Browser execution excluded.|
|pnpm test:labs|60/60|20 cases × Chromium, Firefox, WebKit. Built game canvas, demos, course, city, consumers, GLB, restoration, visual check.|
|IGNITE_D3D=1 + same command|20/20|Same cases on D3D11, including WebGPU probe. Other configurations selected WebGL 2 and CPU fallback.|
|IGNITE_D3D=1 + IGNITE_PROFILE=1|5/5|Three radii, water switches and six new contexts.|
|pnpm test:browser / pnpm test:browser:production|3/3 + 3/3|Existing CPU worker response, invalid message and timeout tests.|
|pnpm build --outDir .ignite/game|Pass|Isolated PWA, 18 precache entries. No tracked dist replacement.|
|python -B manage.py test|16/16|Backend with DJANGO_DEBUG=true and installed Django.|
|python3 -B -m unittest discover -s scripts|7/7|Contribution policy self-tests.|

ES · Los recuentos se solapan entre navegadores y perfiles. La prueba urbana acelerada verifica entrada, destino y salida. El obby completa seis saltos y reaparece. La cámara de materiales vuelve a la posición inicial con error medio final de 0,00000639 unidades por canal RGBA en D3D11, por debajo de 0,001. El desplazamiento deliberado supera 13. No se comparan capturas entre drivers.
EN · Counts are test executions across environments. [Test instructions](../TESTING.md) and [Playwright source](../../../tests/browser/labs.spec.ts) detail the checks. No full playthrough of every Pocket Chaos skill, browser tab suspension matrix, production CSP check, physical gamepad or phone run, 30-minute heap study, multiplayer server test or multi-vendor timing study. These need additional harnesses, services or devices. No sustained performance target is certified across device families.

## Auditoría adversarial / Adversarial review

|Severidad / Severity|Hallazgo y estado / Finding and disposition|
|---|---|
|Critical|Sin defecto crítico reproducido en estas pruebas. / Scope is limited to tested paths.|
|High|Tres importaciones del juego escapaban al lint. Se inyectaron desde el adaptador. / Fixed and checked across 58 IGNITE modules.|
|High|La cápsula ignoraba sensores fijos e impedía terminar el obby. / Enabled kinematic pairs. Verified entry, exit, full route and respawn.|
|High|El frente seco agotaba las subdivisiones. / Stabilized residual flux. Closed basin holds 0.49 m³ over 1,000 steps.|
|Medium|Error de calado de unos 8 mm. / Replaced impulse with one-step force and torque. Draft now within 5 mm for the tested rectangular body.|
|Medium|Objetivo de iluminación tras pérdida de contexto. / Recreate studio on restore. Verified resumed ticks and calls. Visual parity after every loss is open.|
|Medium|Cuatro avisos de desarrollo, chunks grandes y carga de sectores síncrona. / Upgrade build chain with PWA tests. Track decoded asset memory and streaming stalls.|
|Low|Ocho errores de consola por icono ausente. / Added local SVG and reran without filtering errors.|
|Informational|Una comparación exacta falló por dos unidades acumuladas en la primera corrida. / Retest averaged RGBA tolerance with an independent motion assertion. Current run recorded a different small error.|

ES · [Seguridad](../SECURITY.md) y [procedencia](../PROVENANCE.md). La auditoría de producción no notificó vulnerabilidades conocidas. La completa señaló cuatro moderadas de desarrollo en glob y minimatch. Se mantuvieron las versiones transitivas hasta validar una actualización. Carga solo GLB locales de confianza. El límite de 32 MiB de transferencia no acota el coste de decodificación.
EN · Three MIT and Rapier Apache-2.0 notices are copied into SDK and lab builds. Retain them in consumer deployments. Procedural assets and captures were made for this branch. No Sierra Water code or art was imported. No license change, npm publication, online backend or approval for external distribution.

## Criterios de aceptación / Acceptance evidence

ES · Los números remiten al encargo. «Probado» cubre el comportamiento citado. «Medido» identifica una ejecución concreta. «Experimental» requiere más validación. «Parcial» conserva requisitos abiertos.
EN · Numbers match the request. Tested and measured labels apply only to the named checks. Experimental features need broader coverage. Partial entries retain explicit gaps.

|ID|Estado / Status|Evidencia y límite / Evidence and limit|
|---|---|---|
|1, 7|Probado y medido / Tested and measured|Pocket Chaos canvas, break digest and CPU worker. Other table profiles need visual comparison.|
|2–5, 21|Probado / Tested|ESM declarations, import guard and six builds outside repository. Existing game still uses specialized entry points.|
|6, 8, 9|Probado / Tested|Rapier, platform carry, course triggers, suspension, steering, braking and city travel.|
|10–11|Probado / Tested|Material presets, environment, PCF, render callbacks and camera readback. Advanced post effects absent.|
|12|Experimental|Timer and resolution controller, context recovery. No field validation under sustained GPU pressure.|
|13–14|Parcial / Partial|Particle pool, ownership, cancellation and repeated stages. Process heap and long GPU lifetimes unverified.|
|15–17|Probado y medido / Tested and measured|2,000 sector transitions, terrain seams, water volume, draft and live travel. No persistent districts or erosion.|
|18–20|Parcial / Partial|Playable obby, drive and city. Scripted traffic, simple open interiors, limited AI.|
|22–24|Parcial / Partial|JSON, Markdown, runnable tests and bilingual guides. Missing saturation curves and full translated reference.|
|25–26|Documentado / Documented|Dependency notices, asset origin, limits and risk register. External redistribution needs review.|
|27–29|Parcial / Partial|Five presets, independent switches, deferred physics, no real low-end target validated.|
|30|Parcial / Partial|Architecture checks, numerical review and GPU profiling. Independent review and endurance remain open.|

ES · Prioridad inmediata para la revisión de integración y el seguimiento de memoria. Después, perfiles físicos de gama baja, presupuestos de carga y estabilidad de vehículos y fluidos. No se implementaron editor completo, navmesh, climatología volumétrica ni autoridad de red. El acceso a dispositivos de otras familias limita la certificación. Consultar [plan con dependencias](../ROADMAP.md).
EN · First reconcile the overlapping changes and verify repeated teardown, then profile constrained devices and improve streaming, vehicle and fluid stability. Standalone WebGPU support remains experimental. Full networking, advanced terrain and climate, editor and animation tooling remain outside this alpha.

## Actualización de integración / Integration update · 2026-12-17

ES · 5a847da incorpora el commit e20f455 de main, con la vista cenital de [PR 31](https://github.com/thedevhub-uea/billar-2026/pull/31). El arranque conserva el oyente de audio adaptado a la cámara y la inyección de efectos. La cobertura sube a 176/176 pruebas en 25 archivos, con 36,64 % de sentencias y 36,92 % de líneas en el conjunto. El SDK mantiene su cobertura. El control de dependencias pasa en 59 módulos. Se comprobó el tiro manteniendo pulsado el ratón, un desplazamiento de la blanca superior a 3 cm, la disponibilidad de la repetición y la vuelta a Orbital. Pasó en Chromium, Firefox, WebKit y Chromium D3D11. Los datos de rendimiento anteriores mantienen su SHA original.

EN · The updated base adds the merged overhead camera. Preserve its audio listener selection alongside injected feedback. Coverage now reports 176 passed tests across 25 files. The targeted browser test passed in all four configurations after rebuilding the game. It exercises an actual pointer shot, cue-ball motion, replay availability and return to the orbital camera. Prior SDK performance measurements remain tied to their recorded revisions. The [integration record](../../changes/2026-12-17-ignite-integration.md) also documents correction of historical authorship and category metadata verified against PR 30.
