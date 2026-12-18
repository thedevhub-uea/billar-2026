# Protocolo reproducible / Reproduction protocol

## Consolidación / Consolidation · 18-12-2026

ES · Revisar únicamente codex/ignite-consolidation. [Mapa](commit-map.csv) y [referencias](INTEGRATION_PLAN.md). Desde un clon con historia completa, contrastar las puntas originales con la reconstrucción. Los identificadores históricos se conservan en los datos. El último diff permitido sobre c5d5a0c se limita a docs y RELEASE_NOTES.md.

~~~sh
git fetch origin main codex/full-optimization codex/ignite-general-purpose-engine
git merge-base --is-ancestor 3846b0b 8805503
git merge-base --is-ancestor 8c9eb44 c5d5a0c
git diff --exit-code 8805503 c5d5a0c
git diff --exit-code c5d5a0c HEAD -- . ':(exclude)docs/**' ':(exclude)RELEASE_NOTES.md'
git diff --exit-code origin/main HEAD -- dist shared .github
git log --format='%h %an | %cn %(trailers:key=Co-authored-by)' origin/main..HEAD
~~~

EN · Verify each object and parent sequence against the map. Only documentation and release notes may differ from the reconstructed tree. Do not fetch or apply M1 work. Preserve the two hour-long sessions if runtime and test inputs are identical. Repeat long tests for significant runtime changes, or to investigate a reproducible issue. Run the [candidate checks](../RESUME.md) and inspect frontend, backend, secrets and contributions at the latest SHA. Require independent human approval before merge.

[Windows RTX](rtx-20261217/) · [MacBook Air M2 · NOT_TESTED](../roadmap/M2.md) · [MacBook Pro M5 Pro · NOT_TESTED](../roadmap/M5-PRO.md) · [Referencia de juego / Game reference](../../optimization/implementation/RTX-20261217.md)

ES · Desde la raíz de un checkout limpio con los objetos Git de referencia. Usar pnpm 10.0.0 y Node de .nvmrc para la ruta del proyecto. Registrar la versión real y fijar Node 24.14.0 si se reproduce la campaña del 17. Copiar las salidas antes de repetir. No ejecutar dos perfiles o escenas en paralelo para medir rendimiento aislado.
EN · Run from the repository root with the reference commits available. Record exact versions, save outputs after each run and use a separate folder per machine, SHA, channel, profile, viewport, display mode and run order. Separate concurrency stress from isolated throughput.

~~~sh
git status -sb
git rev-parse HEAD
node -p "process.version+' '+process.platform+' '+process.arch"
pnpm --version
pnpm install --frozen-lockfile
pnpm exec playwright install chromium firefox webkit
pnpm prepare:labs
pnpm test:consumers
~~~

ES · Si faltan paquetes en la caché, ejecutar pnpm test:consumers --prime-cache con red y repetir sin opción. El proyecto local incluye licencias, manifest, tipos y vendor/sdk. El control visual se construye sin Rapier. La PWA se compila aparte. No borrar el dist publicado.
EN · Warm the store explicitly if required. The offline test builds fresh projects in temporary directories, limits browser requests to their own local origin and removes the temporary copies. The production PWA is checked separately. Do not overwrite tracked dist.

## Datos de entorno / Environment

- PowerShell — asignar las variables de la columna izquierda. / Set the variables on the left.
- macOS zsh — usar las de la derecha. / Use the right column.

| PowerShell | zsh |
|---|---|
| $env:IGNITE_REPORT_DIR='.ignite/results/run1' | export IGNITE_REPORT_DIR=.ignite/results/run1 |
| $env:IGNITE_REPORT='1' | export IGNITE_REPORT=1 |
| $env:AUDIT_OUT='.ignite/results/run1/pocket' | export AUDIT_OUT=.ignite/results/run1/pocket |
| $env:AUDIT_RAW='1' | export AUDIT_RAW=1 |
| $env:AUDIT_DRIVER='unknown' | export AUDIT_DRIVER=unknown |

ES · Sustituir unknown solo con dato observado. En Windows, nvidia-smi --query-gpu=name,driver_version,memory.total --format=csv y Get-CimInstance Win32_VideoController con campos CurrentHorizontalResolution, CurrentVerticalResolution y CurrentRefreshRate. En macOS, uname -m y sw_vers. Anotar monitor activo, escala, alimentación, foco, frecuencia y presión de memoria. Eliminar nombres de usuario, identificadores y rutas privadas. No publicar volcados completos del sistema.
EN · Record observed display and power state. Do not infer refresh from an average FPS. Capture only selected hardware fields. Never include a serial number, profile path, account or full system report. Store a short run note alongside the machine-generated metadata.

## Confirmación / Confirmation · 18-12-2026

ES · En 6ddcc91, ejecutar en serie core 1920 con AUDIT_CASES=game,macro,follow,orbital,break,contact, quitar AUDIT_CASES y ejecutar latency chrome 12, ignite-frames chrome demos y el viaje de 60 segundos. Usar destinos nuevos. Para la sonda de cierre, usar el script de esta revisión y las demos compiladas de 6ddcc91. El JSON fija el SHA del producto y el SHA-256 del script con finales de línea LF. La sesión larga del 17 usó cc95293.

EN · Use the suite commands below with the stated substitutions and separate output folders. For recovery, start a dedicated headless Chrome with one blank tab. Reuse its context, open a fresh city tab, enter the car and hold W. Sample root group mutations, the next frame interval and unique scene resources. Stop the stage, sample the live browser, dispose it, close the city tab and wait five seconds before resampling. On Windows the script sums private process bytes and Windows GPU counters for the test browser processes only. Other platforms return null. These figures include browser caches and process churn. Keep the laptop protocols separate.

## Suites

~~~sh
pnpm bench:ignite
pnpm test:labs
pnpm test:browser
pnpm test:browser:production
pnpm build --outDir coverage/pwa
node docs/optimization/lab/offline.mjs coverage/pwa
node scripts/ignite-frames.mjs chrome matrix .ignite/results/run1/frames
node scripts/ignite-travel.mjs chrome 3600 1920 medium .ignite/results/run1/city
node scripts/ignite-city-recovery.mjs .ignite/results/run1/recovery 5 30
node scripts/ignite-city-recovery.mjs .ignite/results/run1/recovery-short 10 10
node docs/optimization/lab/run.mjs chrome core 1920 3 60 20
node docs/optimization/lab/run.mjs chrome passes 1920 2 60 20
node docs/optimization/lab/run.mjs chrome cpu 1280 1 1 1
node docs/optimization/lab/run.mjs chrome visual 1280 1 1 1
node docs/optimization/lab/run.mjs firefox rows 1280 2 24 10
node docs/optimization/lab/run.mjs chrome celebration 1920 2 36 10
node docs/optimization/lab/run.mjs chrome families 1920 2 32 8
node docs/optimization/lab/run.mjs chrome vfx 1280 2 24 10
node docs/optimization/lab/run.mjs chrome remount 960 100 1 1
node docs/optimization/lab/run.mjs chrome endurance 1280 1 3600 16
node docs/optimization/lab/latency.mjs chrome 12
~~~

ES · Para entries.mjs chrome fijar AUDIT_BUILD=coverage/pwa. La prueba de entradas navega con rutas locales interceptadas y carece de backend. Repetir con Django para validar la API. Cambiar canal entre chrome instalado, chromium, firefox y webkit en run.mjs y en el viaje. No confundir canales de Playwright con Firefox estable ni Safari. Empezar por quick en equipos nuevos y omitir estrés elevado si no hay margen.
EN · Set AUDIT_BUILD before the Chrome entry test. It intercepts local routes, so validate the server separately. On a new adapter start with quick. Change width among 1280, 1920, 2560 and 3840 only when safe. Full-table stress requires separate supervision. Latency ends at complete render submission. Record unavailable features, failed runs, browser errors and skips.

- ES · bench:ignite mide CPU de juego, entidades, cuerpos, rayos, vehículos, personajes, partículas, agua, terreno y vegetación. test:labs por defecto ejecuta los mismos 20 casos en tres navegadores. Repetir en Windows con IGNITE_D3D=1 para Chromium D3D11 a 1080p y después añadir IGNITE_PROFILE=1 para radios, agua, arranque, 100 montajes, ocho sesiones y Worker de terreno. En otros sistemas, con IGNITE_D3D ausente, IGNITE_PROFILE=1 y pnpm test:labs --project=chromium. Usar una ruta nueva por ejecución de perfiles.
- EN · CPU tests report milliseconds per operation. The browser suite uses the built artifacts, captures screenshots under output/playwright and checks the public package. Profile reports overwrite like-named files. Never apply the Windows ANGLE switch to macOS. Inspect the GPU in each record. Remove the profile variables before the normal suite.
- ES · En el viaje cada bloque de 90 s usa 45 s de avance, 45 de marcha atrás, un tramo a escala 0,8 y reinicio. Guarda cada 15 s. La referencia de cruce es la cámara en Z cada 32 m. Complementar con la sesión de entrada y salida del coche. Los cortes de una hora son acumulados. Para muestras independientes repetir con 900 y 1800 segundos y destinos distintos.
- EN · Travel runs use actual elapsed time with a checkpoint every 15 seconds. The Z-cell counter measures camera movement. It does not time the creation function directly. For a visible travel or game run set SHOW_BROWSER=1. For a native window travel run also set IGNITE_NATIVE=1. Check CSS size, buffer and DPR. A native window may occupy only part of the panel. Keep native, controlled, software, hardware, headless and headed results separate.
- ES · Detener por errores de WebGL persistentes, presión crítica, falta de respuesta, deriva de cuerpos o pérdida de precisión. El viaje limita duración, memoria JS disponible, 180 cuerpos y 150 geometrías. La resistencia del juego detiene la prueba por error GL, presión de heap o bloqueo sostenido. Dejar enfriar y recoger memoria del proceso después de cerrar.
- EN · Stop on persistent context loss, heap pressure, sustained stalls or invalid movement. Use process-level measurements when available. GC can obscure short-run JS changes. No memory counter here measures total GPU allocation.

### Coste de las demos / Fixed demo workloads

ES · ignite-frames admite smoke, demos y matrix. Cada caso usa etapa de producción, 60 imágenes de calentamiento y 180 muestras. Se suspende el bucle de tiempo real y se avanza un paso de 1/60 s por rAF. Los FPS expresan capacidad de presentación con esta carga, no velocidad de juego. Solo una luz proyecta sombras. En la galería se añaden direccionales para medir variantes. La vista del recorrido real es independiente.
EN · The matrix covers eight medium workloads, four resolution and quality sweeps and additional directional lights. Each row has [interval ms, CPU submission ms, GPU query ms or null, calls, triangles, points]. Timers exclude disjoint and unavailable results. The interval ends at the current callback, while CPU and GPU describe work issued there. Compare distributions rather than correlating a single row. Instance and material counts refer to visible scene nodes, before frustum culling. Run smoke first and require a clean exit before interpreting the file.

## Comparación / Comparison

Fijar PAIR_BEFORE=7c7b821 y PAIR_AFTER=855eebe para la referencia histórica o 6bba611 para su árbol equivalente en el historial reconstruido. Los directorios deben ser nuevos. / Pin the two revisions. Use fresh destinations and record both input trees.

~~~sh
node docs/optimization/implementation/paired.mjs .ignite/results/bc chrome 1920 'macro,follow,contact,orbital,break' BC
node docs/optimization/implementation/paired.mjs .ignite/results/cb chrome 1920 'macro,follow,contact,orbital,break' CB
node docs/optimization/implementation/verify-rtx.mjs
node scripts/ignite-evidence.mjs
~~~

ES · Los verificadores comprueban las evidencias versionadas. Copiar una serie candidata a un directorio distinto antes de compararla. Ordenar muestras y elegir el rango superior de p×n. Comparar misma entrada, cámara, calentamiento, resolución, modo y SHA del arnés. Separar CPU de envío, tiempo GPU consultado y rAF. Descartar resultados de consultas inválidas. Aleatorizar el orden de bloques y repetir en frío y caliente antes de atribuir causalidad.
EN · The validators check recorded evidence. Use nearest-rank percentiles. Do not sum overlapping GPU and CPU timings. Isolate frame cadence, submission, solver and display latency. Compare both orders with the same driver, clock, profile, viewport, physical inputs and scene. Archive CSV and raw JSON together.

## Contrato de datos / Data contract

| Serie / Series | Campos y unidades / Fields and units |
|---|---|
| Pocket schema 2 | commit, harness, channel, version, renderer, arch, headless, capabilities, CSS and framebuffer, target. frame, cpu, gpu and plan carry P50/P90/P95/P99, optional P99.9 at 10000 samples, then n. Raw tuples are interval ms, CPU ms, GPU ms or null, plan ms, roots. |
| Latencia / Latency schema 1 | id, warmup, rate, result SHA-256, command, start, end, received, playback, movement and frame in ms relative to command. |
| SDK schema 1 | commit, version or node, arch, scene or CPU rows. Per-demo sorted intervals, FPS, P50/P90/P95/P99 in ms, geometry counts and renderer. Profile-specific data in data. Travel cycles include elapsed ms, duration, scale, framebuffer, ticks, droppedSeconds, ms [P50,P90,P95,P99,max], heap bytes or null and live counters. |
| Recovery schema 1 | Intervals are in ms. Each event indexes the following interval from zero. Resources are sampled once per second. Each live/rest snapshot sums process private, GPU dedicated and GPU shared bytes separately. Compare the process counts too. |
| Consumers | sizes.json is the historical array with additional compressed bytes per JS file. isolated.json schema 1 carries commit, offline flag, project install/build ms and resource bytes. startup.json records a first paint opportunity and resource timing. Compare like builds. |

## Safari real / Real Safari · NOT_TESTED

ES · En el Mac ejecutar pnpm prepare:labs y node tests/browser/labs-server.mjs. Abrir en Safari http://127.0.0.1:4189/labs/labs.html?demo=city&test&quality=medium y /game/index.html?test=1. Anotar versión, DPR, resolución del canvas y adaptador con el inspector. Probar teclado, entrada y salida del coche, reinicio, sonido por gesto, cambio de calidad, vuelta desde segundo plano, tiro, pausa y cámara 6/V. Repetir con las ocho demos y seis consumidores bajo /templates/nombre/dist/index.html. Capturar una línea temporal de CPU y frames y memoria del proceso en los tres cortes. Guardar JSON manual con la plantilla inferior. La versión Safari, el modo visible y un identificador de escena son obligatorios. Un tiempo GPU no expuesto queda null.
EN · Serve the built assets using the local lab server above. Use the actual Safari app. Exercise every demo and template, foreground recovery, audio, top-down aim and reset. Capture Web Inspector timelines, process memory, DPR and actual buffer size at each checkpoint. Preserve separate manual records. The following is an empty schema, never an observation.

~~~json
{"schema":1,"status":"NOT_TESTED","platform":"darwin","arch":"arm64","channel":"safari","headless":false,"commit":null,"version":null,"device":null,"scene":null,"profile":null,"native":null,"css":null,"framebuffer":null,"dpr":null,"refreshHz":null,"renderer":null,"p95Ms":null,"p99Ms":null,"gpuMs":null,"processMiB":null,"pressure":null,"thermal":null,"errors":[]}
~~~
