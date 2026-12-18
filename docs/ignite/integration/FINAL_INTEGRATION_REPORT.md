# IGNITE y Pocket Chaos · Informe de integración / Integration report

17–18-12-2026 · [#19](https://github.com/thedevhub-uea/billar-2026/pull/19) · [#32](https://github.com/thedevhub-uea/billar-2026/pull/32) · [Procedimiento / Method](PROTOCOL.md) · [Datos del juego](../../optimization/implementation/RTX-20261217.md) · [Datos integrados](rtx-20261217/)

## 1. Resumen ejecutivo / Executive summary

**ES** · La integración pasa a un único PR de codex/ignite-consolidation contra main. #19 y #32 se conservan como antecedentes. Se resolvieron los conflictos locales de #19 con main y se incorporó el resultado en #32. El juego conserva el solver, la vista cenital y el Worker. La integración reproduce cinco resultados de tiro y cinco capturas fijas. El SDK añade límites de precarga, recupera recursos y corrige el transporte del personaje. Los principales riesgos abiertos son la variabilidad macro, la validación visual y de periféricos, la descarga de Rapier y el rendimiento en otros equipos. No se ha aprobado, fusionado en main, publicado ni desplegado.

**EN** · Review the unified branch against main. The earlier drafts are historical references. The optimized game and the SDK coexist on the integrated branch. Shot results and fixed views match the selected references. World prefetch, lifecycle and moving supports were repaired. Macro tail variance, human visual assessment, physical devices, the optional physics payload and cross-platform performance remain open. No remote merge, approval, release or deployment.

## 2. Git y procedencia / Git and provenance

| Árbol / Tree | Identidad / Identity |
|---|---|
| Base común anterior de #19 / Earlier merge base | 10f11dcb48116a7c6d4b585dcb050b572771c400 |
| A · main inicial | e20f4550ee3829c632512976b6495809e30d5ec5 |
| B · #19 inicial | 7c7b821cf03b5190a84b66ea09e9ebf0db624875 |
| C · #32 inicial | 6d818d048c22aa6ec9e6d1422adb4fd6fd980588 |
| D · #19 medido / measured | 855eebe5d627b2fc8f0cd5b6d083d412a16f3ecc |
| #19 final · codex/full-optimization | 3846b0b31aafd4dc016087a90335ba27d3d6e427 |
| E · integración de #19 completo / integrated #19 | 488575a0d0bc4b2a506bed3e6ddd9f5f4a88eb05 |
| #32 · código de SDK y demos / SDK and demo sources | f0f55b0fffad40aec07a4216ad5a7674d6395031 |
| #32 · matriz GPU / profiling harness | 9f62d196cb66254e601a7d0d8a9d780c2feb2f4f |
| #32 · candidato final medido / final measured candidate | [6ddcc913711fdc64bdf9e4444e5505c6b1d56825](https://github.com/thedevhub-uea/billar-2026/commit/6ddcc913711fdc64bdf9e4444e5505c6b1d56825) · [CI](https://github.com/thedevhub-uea/billar-2026/actions/runs/50135632756) · [Contribuciones](https://github.com/thedevhub-uea/billar-2026/actions/runs/50135632732) |

[Consolidación](INTEGRATION_PLAN.md) · [Correspondencia de SHA](commit-map.csv) · [Guía M1](M1-FOLLOW-UP.md). El SHA final de #32 fue 88055036826e9c4b977ce3d8a461ea7404da487b. c5d5a0cf96e1f2ea2a0026bfa2e665b0063cfe76 reproduce su árbol completo. Se corrigieron autor y committer en 20 commits de Santiago manteniendo la declaración de asistencia de Codex. Se conservaron intactos los 23 commits anteriores de Santiago y los 12 de Dani Fielding. El trabajo M1 queda fuera. / All 55 original trees match. The new documentation commit follows the reconstructed tip. Resolve the PR head and eventual merge SHA separately.

~~~sh
gh pr list --state all --head codex/ignite-consolidation --json number,state,headRefOid,mergeCommit
git log -1 --format=%H -- docs/ignite/integration/FINAL_INTEGRATION_REPORT.md
~~~

[Inventario por archivo / Path inventory](paths.csv) · [Plan y solapes / Plan](INTEGRATION_PLAN.md)

- 6065d73 · RELEASE_NOTES, src/app.ts y src/engine/game-engine.ts. Se preservaron las entradas, CPU, scoring y reglas de #30, cancelación, restauración y vista cenital de #31. Se recuperó la atribución verificada de #30. / Retained both histories, game rules, CPU turns, stale response cancellation, scoring, restore and overhead controls.
- ada45b8 · src/ignite/app.ts y src/ignite/main.ts. Conservar presets visuales, recuperación y reloj. Resolver el solape de efectos en src/adapters/ignite/sandbox.ts sin duplicar la suscripción. 488575a conservó las entradas de ambos lados del segundo conflicto de notas. / Keep injected feedback at the adapter and retain both sets of records.
- cc95293, fa31653, eac6336, 416f9e8, 09135fd y f0f55b0 · SDK, assets, consumidores, soporte y pruebas. Se mantienen los commits originales de los colaboradores. La intervención de Codex está identificada en docs/changes. Santiago figura como responsable de revisión. / Original authorship remains in Git. Review ownership does not imply implementation or approval.

**Orden / Order** · Revisar una sola vez el candidato unificado. Exigir los cuatro controles, resolución de hilos, revisión de otro grupo y aprobación independiente de CODEOWNERS. Preferir commit de fusión, validar el nuevo main y solo entonces comenzar el PR M1. / Require all four checks and independent approval of the current head. Keep the source branches, validate the merged tree, then start the M1 branch.

## 3. Pocket Chaos · #19

| Fases | Estado acotado y evidencia / Scoped status and evidence |
|---|---|
| 0 | VERIFIED local · bases Git, [comparación](../../optimization/implementation/RTX-20261217.md) y perfiles fijados. |
| 1 | VERIFIED local · Firefox de Playwright, filas nativas a bandas, 77 → 5 llamadas medianas, 2523136 bytes en ambas, P95 1049 → 13 ms, hashes iguales. Firefox estable sin probar. |
| 2A–B | VERIFIED local · sincronía de eventos, errores, timeout, cancelación, restore, cinco casos y tres mensajes de Worker. Sin reproducción especulativa. |
| 3–4 | PARTIAL · continuidad temporal y prioridad por contacto implementadas. 466996 raíces macro. Pendiente juicio óptico bajo saturación y movimiento libre. |
| 5 | VERIFIED local · 100 ciclos View, 52 geometrías, 15 texturas, 11 programas. [Una hora](../../optimization/implementation/results/rtx-20261217/endurance/chrome-endurance-1280.json), 516301 imágenes, 143,42 FPS medios. Mediana P95 por ventana 7,4 ms, peor P99 de ventana 24,9 ms. Sin medición exhaustiva del proceso gráfico. |
| 6 | PARTIAL · chispas, anillo y confeti en eventos acotados, otras familias en laboratorio. [30 cargas](../../optimization/implementation/results/rtx-20261217/endurance/families.csv) de 1000 a 100000 por familia. No se alcanzó P95 de 16,67 ms en esa vista. Mezcla de 8153 a 7,6 ms. Falta calibrar overdraw y prioridad simultánea. |
| 7–8 | PARTIAL · sombras reutilizadas e invalidadas, adaptación del sandbox en ventanas de 90, espera de 90 y recuperación tras tres ventanas. Mantiene escala si faltan consultas o predomina CPU. La resolución se ajusta entre 75 y 100 % del valor manual. Presupuestos independientes por subsistema aún incompletos. |
| 9–10 | PARTIAL · PWA local, subruta, MIME, offline, scripts y Worker del origen. Sin certificación del servidor desplegado ni dispositivos físicos. |
| 11–12 | PARTIAL · pruebas locales y dos órdenes tras corregir una primera cola peor en seguimiento. Incertidumbre macro y evaluación humana abiertas. |

El solver de partida ejecuta 480 Hz y tres iteraciones con subdivisión por velocidad y redes. Respecto a #19 el único cambio en sim es la reexportación de la misma secuencia pseudoaleatoria desde runtime. No se cambian diámetro, masa, escala, tick de contratos ni reglas por preset. Ver [límites por ID](../../optimization/implementation/KNOWN-LIMITATIONS.md).

**EN** · Local checks cover the frozen baseline, band uploads, solver, Worker and lifecycle. The gameplay clock remains independent from display settings. Optical review, effect budget calibration, per-system adaptation and external compatibility still require follow-up. The one-hour average hides slower windows. The family stress test bypasses only lab mesh limits.

## 4. SDK · #32

La raíz ESM y las cinco subrutas se describen en [RESUME](../RESUME.md). El Runtime controla fases y descarte. PhysicsScene enlaza Rapier a Stage e interpola transformaciones. El motor de billar conserva fricción, giro, colisiones y reglas propias. La cola de sectores crea primero la zona de colisión, limita a dos las altas lejanas por actualización de la ciudad y descarta encargos obsoletos. La histéresis retiene una corona adicional. La generación sigue siendo síncrona.

**EN** · Public entries expose runtime, typed scene composition, optional rigid bodies, rendering, local model loading and experimental WebGPU. Game feedback belongs to the adapter. The SDK particle buffer supports general simulation. Billiard celebrations use analytical shaders. The two paths have different ownership, units and presentation clocks. They do not consume the solver random stream. The city still lacks persistent neighborhoods and full traffic simulation.

### Consumidores / Consumers

f0f55b0 · [Tamaño y dependencias](rtx-20261217/sizes.json) · [Instalaciones sin red](rtx-20261217/isolated.json) · [Recursos y arranque](rtx-20261217/startup.json). Bytes JS sumados por fichero, gzip 9 y Brotli 6. Transferencia HTTP local sin comprimir, con documento y recursos observados. Compilación aislada incluye tipos. Arranque hasta primera oportunidad de pintura del canvas, una muestra, sin garantía de interacción.

| Proyecto | Líneas escena / TS | JS | gzip | Brotli | HTTP bytes | Build ms | Inicio ms |
|---|---|---|---|---|---|---|---|
| Physics | 69 / 240 | 4911896 | 1788581 | 1529770 | 4916958 | 2313 | 142 |
| Obby | 80 / 350 | 4928564 | 1793950 | 1534242 | 4933624 | 2507 | 136 |
| Adventure | 74 / 344 | 4939147 | 1797253 | 1537298 | 4944212 | 2493 | 139 |
| Drive | 66 / 336 | 4912890 | 1789830 | 1530268 | 4917951 | 2450 | 138 |
| City | 189 / 459 | 4939590 | 1797993 | 1538265 | 4944650 | 2472 | 130 |
| First | 15 / 15 | 4892272 | 1780864 | 1520444 | 4893124 | 2267 | 235 |
| Visual · control | 11 / 11 | 553163 | 135863 | 124415 | 554015 | 2073 | 101 |

El coste de Rapier compat con WASM embebido persiste. El chunk conjunto de las demos sigue en 4332813 bytes y 1669,29 kB gzip de Vite. Physics aislado carga un chunk de 4533511 bytes que incluye módulos compartidos. Cada consumidor físico tiene una sola copia en el grafo. Materials y VFX no solicitaron el chunk físico. Visual no instala el peer de Rapier. ESM, exports y sideEffects permiten excluir entradas. Se mantiene la carga diferida de game donde procede. Separar el WASM externo requeriría repetir offline, cabeceras, arranque y licencias.

**EN** · All six original examples use physics. An additional control proves rendering without Rapier. The local offline install needs a primed dependency store. Builds copied the package and notices, ran outside the repository and served only local resources. Physical payload remains large. The table counts all JS chunks. It measures startup opportunity, not time to user interaction or developer productivity.


## 5. Rendimiento / Performance

Windows 11 Pro Insider 10.0.26340 x64, i7-10700K, RAM 32 GB, RTX 3060 Ti 8 GB, 610.88, Node 24.14.0, pnpm 10.0.0. WebGL 2, Chrome 159 ANGLE D3D11 headless y Chromium 160 D3D11 para perfiles. WMI indicó 1080p a 60 Hz. La cadencia observada de rAF rondó 6,9 ms en Chrome. Los buffers 4K son controlados. No se verificó el barrido físico de ninguno de los monitores. Las primeras series de E y de las demos coincidieron al menos en parte con el recorrido prolongado del día 17. El día 18 se repitieron por separado.

### Pocket Chaos · E

[Datos de 488575a](rtx-20261217/pocket/chrome-core-1920.json). CSS 1920×1080, DPR 1. Tres series de 60 tras 20 imágenes de calentamiento. Intervalos y medianas en ms. Heap de JS observado en MiB, sin asumir memoria total de GPU. Los conteos de la escena son del último frame.

| Escena | Preset y objetivo | FPS | P50 / P90 / P95 / P99 | CPU P50 | GPU P50 | Llamadas | Triángulos | Heap |
|---|---|---|---|---|---|---|---|---|
| Juego | Low 1344×756 | 144,02 | 6,9 / 7,4 / 7,6 / 7,8 | 1,1 | 3,44 | 60 | 481634 | 69,1 |
| Macro | Medium 1920×1080 | 143,98 | 6,9 / 7,3 / 7,4 / 7,6 | 1,0 | 4,71 | 44 | 3211900 | 110,5 |
| Seguimiento | Medium 1920×1080 | 142,86 | 6,9 / 7,6 / 7,8 / 10,3 | 2,3 | 6,68 | 74 | 4092176 | 109,5 |
| Orbital | Medium 1920×1080 | 144,02 | 6,9 / 7,4 / 7,5 / 7,7 | 1,0 | 2,65 | 57 | 515586 | 107,8 |
| Rotura | Medium 1920×1080 | 143,14 | 7,0 / 7,4 / 7,6 / 9,2 | 1,6 | 6,42 | 74 | 941634 | 121,1 |
| Contacto | Medium 1920×1080 | 143,97 | 6,9 / 7,3 / 7,3 / 7,7 | 0,9 | 4,52 | 44 | 3705592 | 116,2 |

**Antes y después B/D** · En dos órdenes de ejecución, seguimiento bajó de 3,1 y 3,2 a 2,2 ms CPU P50. Planificación de 1,6 a 0,8. P95 de 8,1 a 8,0 y de 9,4 a 7,9 ms. Macro pasó de 7,4 a 7,3 y de 7,4 a 7,6 ms. Las cinco capturas de E coinciden byte a byte con D y con la referencia inicial. La diferencia de longitud de las series impide usar E como tercer par idéntico. [Macro](rtx-20261217/pocket/macro.webp) · [Estela](rtx-20261217/pocket/wake.webp) · [Contacto](rtx-20261217/pocket/contact.webp) · [Orbital](rtx-20261217/pocket/orbital.webp) · [Segmentos](rtx-20261217/pocket/segments.webp).

[Latencia E](rtx-20261217/pocket/chrome-latency.json) · 12 órdenes analizadas y una de calentamiento por caso. Orden → primer envío completo con movimiento, P50 / P95 ms. Simple 611,6 / 618,2. Rotura 214,9 / 250,1. Giro 215,6 / 236,8. Corte 195,4 / 221,5. Cámara lenta ×0,1 1778,6 / 1818,7. En rotura, medianas de inicio 0,2, fin del cálculo 33,5, recepción 34,9, inicio de reproducción 34,9 y primer cambio de posición 212,7 ms. El intervalo incluye recorrido del taco. El resultado previo de D fue 208,7 / 216 ms. Muestras pequeñas con distinta carga de fondo. Investigar la cola antes de atribuirla al código.

### IGNITE · RTX

[JSON de 39 cargas](rtx-20261217/chrome-matrix.json) · [CSV](rtx-20261217/matrix.csv) · [Sesiones](rtx-20261217/sessions.json) · [Capturas nuevas](rtx-20261217/screens/). Medidas de 9f62d19 sobre las demos compiladas de f0f55b0. Una actualización de 1/60 s por imagen, 60 de calentamiento, 180 muestras. A 1080p Medium las ocho escenas estuvieron entre 143,97 y 144 FPS, P95 de 7,0 a 7,1 ms y P99 de 7,1 ms. Margen limitado por el reloj de presentación. La siguiente tabla muestra P95 de envío y consulta GPU en ms.

| Demo | CPU | GPU | Llamadas | Triángulos | Cuerpos | Instancias |
|---|---|---|---|---|---|---|
| [City](rtx-20261217/screens/d3d-city.png) | 2,5 | 4,09 | 130 | 20992 | 102 | 944 |
| [Drive](rtx-20261217/screens/d3d-drive.png) | 1,9 | 0,57 | 335 | 13528 | 87 | 196 |
| [Physics](rtx-20261217/screens/d3d-physics.png) | 1,5 | 3,45 | 106 | 17544 | 53 | 0 |
| [Obby](rtx-20261217/screens/d3d-obby.png) | 1,6 | 3,92 | 156 | 4128 | 13 | 0 |
| [Water](rtx-20261217/screens/d3d-water.png) | 2,6 | 3,87 | 46 | 14816 | 14 | 128 |
| [Materials](rtx-20261217/screens/d3d-materials.png) | 1,0 | 0,39 | 67 | 116576 | 0 | 2500 |
| [Adventure](rtx-20261217/screens/d3d-adventure.png) | 1,3 | 2,96 | 52 | 41050 | 2 | 460 |
| [VFX](rtx-20261217/screens/d3d-vfx.png) | 1,3 | 0,37 | 6 | 24 | 0 | 0 |

VFX usa puntos, 14830 en la última imagen. El recuento de instancias no los incluye. City Medium 3840×2160 marcó 143,20 FPS, P95 de 7,1 y GPU P95 de 5,92 ms. El salto a Ultra en 1080p está limitado por DPR 1. Cambian las sombras. En [agua](rtx-20261217/water-passes.json), las medianas GPU fueron 0,15 ms sin PCF ni entorno, 0,38 con entorno, 1,89 con PCF y 2,12 con ambos. Esta reflexión usa un mapa de entorno. No se simula refracción avanzada. Los escenarios con hasta ocho luces direccionales conservan una sola sombra. Ninguna prueba corta determina el máximo de carga de una ciudad real.

[31 microbenchmarks CPU](rtx-20261217/cpu.md) · P95 por operación en ms. 10000 entidades 4,66, 1000 contactos activos 2,54, 40 vehículos 0,36, 64 personajes 0,94, 50000 partículas 1,22 y terreno de 128² 8,64. Costes sintéticos por separado. [Generación de terreno](rtx-20261217/tiles.json) con idénticas alturas en 40 muestras tras cinco calentamientos por tamaño. Local / Worker P50 en ms para 16², 64² y 128² respectivamente 0,2 / 0,3, 2,7 / 3,0 y 10,8 / 11,2. Arranque frío de 16 ms. No se incorporó el Worker a la ciudad. El experimento mide cálculo de altura y devolución del buffer. La liberación del hilo principal durante generación pesada merece un ensayo con precarga y cancelación.

[Ciudad antes](rtx-20261217/before/travel.json), 45 s · [después](rtx-20261217/travel-2.json), 60 s de conducción real con radio 2. La segunda recorrió 1584,4 m a 143,99 FPS, P99 de 7,1 ms, máximo de 7,2 ms y cero tiempo descartado tras calentar, con picos de 108 cuerpos y 34 geometrías. La referencia también rondó 144 FPS. La cola limita las altas lejanas por paso. Estas muestras no demuestran una aceleración general. [Ciclos de Stage](rtx-20261217/lifetimes.json) verifican dimensiones y restauración en los cinco perfiles.

**EN** · CPU submission, GPU queries and frame intervals overlap. Their times are not additive. The fixed workload tests presentation under one step per frame. The city drive measures elapsed time. The P95 at 4K in one scene and short 144 FPS plateaus do not certify every device or a 144 Hz physical display. Solver timing is distinct from first moving frame and scanout. The large terrain case is a stronger candidate for asynchronous work than small synchronous sectors.


### Recorrido continuo / Continuous drive · 17-12-2026

[240 ventanas de City](rtx-20261217/city-hour.json) · cc952939673bbdff2d558a31b503196dc2be8713, anterior a las correcciones posteriores del SDK. Chrome 159, WebGL 2, Medium, radio 2 y DPR 1. Entrada al coche, seguimiento, 45 s de avance y 45 de marcha atrás por bloque, con reinicio entre bloques. 200 ventanas a 1920×1080 y 40 a 1536×864. Los tres cortes son acumulados en la misma sesión. El contador de cruces registra cambios de celda de 32 m de la cámara en Z dentro de cada ventana. Se excluyen los intervalos entre ventanas. Los cambios de preset y la salida del vehículo se probaron por separado.

| Minutos | Frames | FPS | Mediana de P95 por ventana (ms) | Peor P99 de ventana (ms) | Cruces | Mayor intervalo al cruzar (ms) | Pasos | Tiempo descartado (s) |
|---|---|---|---|---|---|---|---|---|
| 15 | 128858 | 143,16 | 7,1 | 20,8 | 1039 | 34,7 | 54001 | 0 |
| 30 | 258131 | 143,39 | 7,1 | 20,8 | 2084 | 34,7 | 108006 | 0 |
| 60 | 497820 | 138,28 | 7,1 | 69,5 | 4172 | 69,6 | 215989 | 0 |

**Estabilidad** · Las ventanas 198–215 bajaron a 73,39 FPS en conjunto. Cinco promediaron menos de 60 con mínimo de 38,38. Las últimas 25 recuperaron 143,94 FPS y el peor P99 de ese tramo fue 7,1 ms. El intervalo más largo de toda la hora fue 97,3 ms en la ventana 54. No hay trazas sincronizadas que permitan atribuirlo a sectores o carga externa. Los picos fueron 109 cuerpos, 34 geometrías registradas por el renderer y 140 llamadas. Cuatro texturas y once programas en los 240 cortes. Mínimos del heap JS en bloques de diez minutos en MiB — 17,12 / 14,40 / 18,04 / 14,32 / 15,68 / 14,42. Sin tendencia creciente de esos mínimos ni errores del navegador. La media no garantiza 60 FPS estables.

**EN** · The one-hour run contains cumulative checkpoints, camera cell crossings and resolution scale changes. Five windows fell below 60 FPS. Recovery at the end and bounded body, geometry, texture, program and heap counts do not identify the cause of the slowdown. The camera crossings are a proxy. The next test observes scene mutations directly.

### Comprobación en serie / Sequential confirmation · 18-12-2026

[Seis vistas](rtx-20261217/confirm/chrome-core-1920.json) · [Tiros](rtx-20261217/confirm/chrome-latency.json) · [Ocho demos](rtx-20261217/confirm/chrome-demos.json) · [Conducción](rtx-20261217/confirm/travel.json). 6ddcc91 en el mismo equipo, versión de Chrome y controlador, sin otra campaña en paralelo. A 1080p el seguimiento registró 2,1 ms CPU P50 y 7,5 ms P95 de intervalo. Macro dio 0,9 y 7,4 ms. Las ocho demos dieron 7,0–7,1 ms P95. En 60,007 s de ciudad se midieron 8639 frames, 143,97 FPS, peor P99 de ventana 7,1 ms, máximo 13,9 ms y cero tiempo descartado.

| Orden → envío con movimiento / Command to moving frame | P50 ms | P95 ms |
|---|---|---|
| Simple | 617,4 | 623,1 |
| Rotura / Break | 208,5 | 215,5 |
| Giro / Spin | 215,2 | 243,4 |
| Corte / Cut | 194,7 | 215,7 |
| Lenta / Slow ×0,1 | 1778,2 | 1805,3 |

En rotura el cálculo acabó a los 30,6 ms P50, recepción e inicio de reproducción a los 30,8 y movimiento a los 207,7. La cola de 250,1 ms no se repitió. Giro sí presentó un P95 mayor. Cada P95 es el máximo de doce tiros por rango superior. Los cinco resultados físicos coinciden con D en las 60 repeticiones. No se asigna causalidad al cambio de carga ni se mide el barrido de pantalla.

**EN** · Serial runs confirmed the selected game results and the eight short demo profiles. Break latency returned close to D while spin had a longer tail. Small sample sizes and uncontrolled background activity limit inference. The 60-second repeat checks the newer code and cannot replace another full hour.

### Altas, bajas y cierre / Sector churn and teardown

[Sonda](../../../scripts/ignite-city-recovery.mjs) · [Datos de cinco viajes de 30 s](rtx-20261217/confirm/recovery.json). Cada viaje cargó 115 grupos de sector y retiró 110 durante la conducción. El tramo medido termina antes del cierre de la escena. Los 345 intervalos siguientes a una o varias mutaciones dieron P95 / P99 / máximo de 7,1 / 7,1 / 13,8 ms. Los otros 21257 dieron 7,0 / 7,1 / 14,0 ms. El coste incluye todo el frame. En las muestras de escena de un segundo hubo 194–224 nodos, 117–137 materiales y 54–64 geometrías distintas, incluidas las ocultas, con 85–103 cuerpos. El contador de geometrías del renderer refleja únicamente recursos registrados. Estos cinco tramos cortos no reprodujeron el pico de la sesión prolongada.

| MiB · Chrome | 1 | 2 | 3 | 4 | 5 |
|---|---|---|---|---|---|
| Privada, escena detenida / Private, stopped | 447,86 | 444,62 | 443,84 | 444,39 | 444,17 |
| Privada tras cierre / Private after close | 361,89 | 358,90 | 344,68 | 345,30 | 360,97 |
| GPU dedicada tras cierre / Dedicated after close | 169,23 | 170,12 | 153,67 | 153,60 | 170,49 |
| GPU compartida tras cierre / Shared after close | 3,60 | 3,72 | 4,10 | 4,10 | 4,74 |

Se midieron ocho procesos con la pestaña de prueba abierta y siete a los cinco segundos de cerrarla. El contexto de navegador mantuvo una pestaña vacía. La memoria privada cayó en cada cierre. La memoria dedicada retuvo asignaciones tras cerrar. La compartida subió 1,14 MiB entre los extremos.

En una instancia nueva se hicieron [diez viajes de 10 s](rtx-20261217/confirm/recovery-short.json), con el mismo reposo de 5 s. Tras cada cierre la memoria privada osciló entre 344,43 y 373,44 MiB y la dedicada entre 153,10 y 170,37 MiB. La serie de memoria compartida fue 4,05 / 3,99 / 3,99 / 4,24 / 4,61 / 4,74 / 4,61 / 4,61 / 4,74 / 4,74 MiB. Las dos series tienen duraciones diferentes y muestran fluctuaciones. Antes de concluir que hay una fuga, aislar procesos y distinguir cachés del navegador de recursos cuyo propietario sigue vivo.

**EN** · Ten shorter repeats in a fresh browser measured memory after the same five-second rest. Keep the two workloads separate. The probe groups direct scene additions and removals by frame. It records the next animation interval and counts distinct resources once a second. Only processes belonging to the dedicated test browser are included. Windows counters include browser allocations and caches. A tab closing also changes the process count. No individual allocation can be attributed to IGNITE from these counters alone.

## 6. Validación / Validation

### 18-12-2026 · Candidato unificado / Unified candidate

Las pruebas de producto se repitieron sobre c5d5a0c en un checkout separado. El commit documental siguiente solo modifica el plan, los registros y las instrucciones. La ruta de verificación está en [RESUME](../RESUME.md) y el [protocolo](PROTOCOL.md). GitHub publica el resultado de los cuatro controles y de la revisión para el SHA final. Confirmarlos antes de fusionar.

| Comprobación / Check | Resultado / Outcome |
|---|---|
| Integridad / Integrity | 55 árboles equivalentes, mismos padres en orden según el mapa, fechas y mensajes. Cero cambios de producto, pruebas, datos crudos, dist, shared o workflows por la reconstrucción. |
| Instalación y build / Build | Node 24.14.0, pnpm 10.0.0, lock congelado, ESM y declaraciones de las seis entradas, juego compilado fuera de dist, 19 entradas PWA. |
| Juego / Game | Cobertura y 214 Vitest en 36 archivos. Los tres casos del Worker pasaron en desarrollo y producción. Recuperación del contexto y carga offline de 15 recursos con CSP y MIME. Dos 404 de CSRF previstos en la sonda estática sin Django. |
| Demos / Labs | 20 casos × Chromium, Firefox y WebKit = 60. Repetición D3D11 de los mismos 20. Cero fallos y cero omisiones. Pasaron además ocho perfiles, incluidos 100 ciclos de Stage y cinco restauraciones, audio, entrada, calidad, terreno y ciudad a tres radios. |
| Consumidores / Consumers | 7 instalaciones aisladas sin red con caché preparada. Los seis consumidores físicos incluyen una copia de Rapier 0.21.0 cada uno. Visual conserva 553163 bytes JS y excluye Rapier. |
| Dependencias / Dependencies | Auditorías completa y de producción sin avisos conocidos. Se verificaron los avisos MIT y Apache-2.0 del SDK. Rapier 0.12.0 es transitivo de @types/three en desarrollo. No aparece como segunda copia en los bundles de consumidores. |

**EN** · The reconstructed product tree passed the isolated builds, seven consumer installs, browser and Worker checks above. The original hour-long measurements remain dated evidence. We recalculated both averages, the paired tracking and macro percentiles and the break latency from the unchanged raw records. Code, fixtures, benchmarks and licenses remain identical. No M1 commits were used. A green build does not substitute for independent approval.

### Campaña original / Original campaign

| Prueba / Test | Resultado y alcance / Result and scope |
|---|---|
| #19 · 3846b0b | 163 Vitest, 27 archivos. 7 de gobernanza y 16 Django. [CI](https://github.com/thedevhub-uea/billar-2026/actions/runs/50131558933) y [política](https://github.com/thedevhub-uea/billar-2026/actions/runs/50131558280) correctas. |
| #32 · 5ef9940 | 214 Vitest en 36 archivos. La ejecución de cobertura repite los casos. 41,66 % sentencias, 43,72 % ramas, 48,13 % funciones y 42,05 % líneas. No cubre exhaustivamente el render GPU. |
| Worker | Tres escenarios únicos en desarrollo y los mismos tres en producción, respuesta real, entrada inválida y timeout con fallback. Pruebas unitarias adicionales de cancelación, respuesta obsoleta y restauración. |
| Navegadores / Browsers | f0f55b0 · 20 casos × Chromium, Firefox y WebKit de Playwright = 60. Otros 20 en Chromium D3D11. Cero saltos o fallos de esas ejecuciones. Chromium por defecto usó SwiftShader. WebKit en Windows no acredita hardware Apple. |
| Perfiles / Profiles | Ocho pruebas adicionales D3D11. Tres radios, agua, arranque de proyectos, ciclos de contexto, audio y controles de las ocho demos, y comparación de terreno. El probe D3D11 eligió webgpu/gpu. Los otros tres eligieron webgl2/cpu. |
| Integridad / Integrity | Cinco tiros con 60 muestras tras calentamiento, comparación Worker/síncrono y entre D y E. [Tres pruebas](../../../tests/ignite/visual-parity.test.ts) de 960 pasos por variante, cinco variantes por caso. Incluyen cuaterniones, spin, posición, velocidad, eventos y caída en tronera. La presión adaptativa se induce en el controlador, sin simular el hardware. |
| Visual | Cinco WebP iguales. Cámara fija de ida y vuelta con error medio D3D11 de 0,00000157 frente al límite 0,001 y cambio de vista 13,10 superior a 1. [Pocket Chaos](rtx-20261217/screens/pocket.png) y ocho capturas nuevas. Obby llega a meta mediante saltos programados. |
| Distribución / Distribution | Siete instalaciones nuevas con caché local, siete compilaciones y arranques locales. Tipos, lint y 63 módulos sin problemas de límites. Build de juego aislada con 19 entradas PWA y 15 recursos comprobados en la prueba de recarga offline. |
| Fuera de prueba / Not tested | Firefox estable del sistema, Safari real, Apple Silicon, pantallas y mandos físicos, evaluación artística, servidor publicado, revisión independiente y latencia de barrido. |

**Fallos y repetición** · La primera instalación offline carecía de un tarball de PostCSS. Se completó la caché y se repitió sin red. La primera prueba de giro midió 52 cm de desviación. Se corrigió el doble transporte, se añadió barrido y se propagó la transformación al reaparecer. Una prueba de remonte aceptaba 1×1. Se rechazó el resultado y se corrigió la realimentación del tamaño intrínseco. Se ajustó la prueba al límite de DPR real del Stage. El primer escenario cenital de Node necesitaba dimensiones del viewport. Se fijaron en la prueba. Se separó la evidencia temporal de la validación del árbol Git. Las repeticiones pertinentes pasaron, sin rebajar tolerancias.

**EN** · Coverage is a repeated execution. Browser projects reuse the same 20 tests. The eight profile tests include aggregate scenarios. Installation, rider transport, viewport sizing and the initial Node environment exposed failures during development. Follow-up runs passed with explicit dimensions, resource checks and unchanged tolerances. The tests cover selected gameplay and rendering paths, without certifying all permutations.

## 7. Seguridad, licencias y revisión adversarial / Security and adversarial review

[Seguridad](../SECURITY.md) · [Procedencia](../PROVENANCE.md) · [Recuperación y Worker](rtx-20261217/pocket/chrome-entries.json)

| Gravedad / Severity | Hallazgo, acción y riesgo residual / Finding, action and residual risk |
|---|---|
| Critical | Ningún defecto reproducible identificado en las pruebas ejecutadas. Sin certificación de ausencia global. / None observed within tested scope. |
| High | Se comprobó si la entrada de modelos podía declarar arrays enormes con archivos pequeños. Se añadió límite de 128 MiB a accesores, validación de chunks, cancelación y pruebas. Sigue restringido a assets de confianza. / Declared allocation amplification was bounded. Never use as an untrusted upload sandbox. |
| Medium | Se corrigieron desplazamiento duplicado, apoyo obsoleto, realimentación del canvas, cierres repetidos y retención del control de materiales. El tiempo de GPU ausente conserva la escala en el juego. Resta calibración por subsistema, perfiles reales y atribución de memoria nativa. / Repaired platform, resize and lifetime defects. Remaining hardware and process-memory checks are documented. |
| Medium | Los cuatro avisos históricos de desarrollo de glob/minimatch se trataron en la cadena Workbox. Instalación congelada y ambas auditorías sin avisos conocidos en esta revisión. Repetir al cambiar el lockfile. / Scoped override and dependency checks. No audit exclusions. |
| Low | Dos respuestas 404 de CSRF en la sonda de entradas con servidor simulado sin Django. Pruebas de API separadas. Chunks grandes, deprecación de pnpm y tamaño de física visibles. / Two absent CSRF endpoints on the static fixture. Keep backend and host policy checks distinct. |
| Informational | WebGPU experimental, temporizadores disjuntos o sin extensión, datos de software y valores ocultos se tratan por separado. / Separate device capabilities, software rendering and unavailable timings. |

Se mantuvieron CSP de scripts del mismo origen, rutas relativas, MIME y Workers en la prueba local. No se modificaron CORS, permisos, dist, shared ni workflows. El SDK entrega los avisos de Three y Rapier. Se respetan las atribuciones del proyecto. Ningún código o recurso de Sierra Water o de un videojuego de referencia fue incorporado. No se concede licencia de redistribución. No cargar snapshots de fuentes no revisadas.

**EN** · This adversarial self-review still requires independent human verification. Check hosted headers, WASM permissions, third-party notices and decoded texture limits before release. The PWA and lab outputs have separate dependency graphs. No production policy was relaxed.

## 8. Plan / Roadmap

[Plan canónico](../ROADMAP.md) · [36 fases](../PROGRESS.md) · [Tareas](../roadmap/MASTER_BACKLOG.md) · [Continuación](../RESUME.md). Conservar alpha.1 privada. Alpha.2 es una propuesta para la estabilización actual. Sigue la matriz de dispositivos, render, mundo, física, Studio, gameplay, WebGPU, integración urbana, API candidata y 1.0. Próxima tarea IG-36, acompañada por IG-02 e IG-29. / Keep alpha.1 private. Human integration and regression review precede new features. No schedule or release commitment.

## 9. Respuestas para revisión / Review decisions

1. **¿#19 listo para revisión?** Su contenido está incluido en el candidato único. Conservar el PR de origen como referencia. / Review the optimization through the unified PR.
2. **¿#32 listo para revisión?** Su árbol se conserva en c5d5a0c. Revisar el SDK junto con el juego. / Review both together.
3. **¿Sin perder funciones?** No se detectó una regresión bloqueante en los casos probados. Repetir tras cambiar la base. / Selected cases preserved behavior. Recheck the new base.
4. **¿Conflictos?** Notas, arranque, GameEngine, app y main de IGNITE y solape semántico de feedback. Se retuvieron ambos historiales. / Both histories and adapter injection retained.
5. **¿Física de Pocket Chaos?** Sí en el corpus. Mismo solver, reloj y secuencia aleatoria. Sin garantía bit a bit entre CPU distintas. / Same solver within this environment.
6. **¿Realismo de fibras?** Escala nominal, iluminación y capturas preservadas. Falta valorar parpadeo con movimiento libre. / Scale and fixed views match, motion needs review.
7. **¿Regresión macro corregida?** No demostrada en la Radeon original. En RTX el signo varía según el orden. / No conclusive cross-device fix.
8. **¿Mejora del seguimiento?** Sí, menor mediana CPU y mejora de P95 en ambos órdenes B/D. / Both paired orders improved.
9. **¿Latencia real?** La rotura marcó 214,9 / 250,1 ms P50 / P95 en E y 208,5 / 215,5 ms en la repetición en serie. Presentación física desconocida. / Command to submission only.
10. **¿VFX integrados?** Sí en impacto, combo y cierre. Monedas, humo y fragmentos siguen en laboratorio. / Selected bursts in gameplay.
11. **¿Capacidad?** Mezcla de 8153 y hasta 100000 instancias por familia aislada bajo condiciones concretas. No hay máximo universal demostrado. / No universal ceiling.
12. **¿Rendimiento?** En torno a 144 FPS a 1080p Medium en muestras cortas de las ocho demos. En la hora de City, 138,28 FPS y cinco ventanas bajo 60. Ver colas y carga fija en §5. / Refresh-limited, scene-dependent.
13. **¿Fugas demostradas?** Se corrigieron vías de retención. Los contadores revisados no demuestran una fuga sostenida tras los cambios. Se midió memoria tras cerrar City en Windows. Queda ampliar el tiempo de reposo y rastrear asignaciones. / No sustained leak demonstrated by these counters. Extend the post-close observation period.
14. **¿Qué revisa Santiago?** Cámara 6/V, tiro táctil y con ratón, pausa, reglas, CPU, carga, recuperación, movimiento reducido, ambas mesas, brillo y trazabilidad de licencias. Confirmar revisión externa. / Verify controls, gameplay, visual continuity and provenance.
15. **¿M2?** [NOT_TESTED](../roadmap/M2.md). ARM64, 16 GB, presión, DPR, térmica pasiva, Safari y perfiles conservadores. / Check sustained low-power operation.
16. **¿M5 Pro?** [NOT_TESTED](../roadmap/M5-PRO.md). ARM64, 48 GB, refrigeración activa, perfiles altos, Safari, WebGL 2 y WebGPU. / Compare matching and native workloads.
17. **¿Qué queda?** Render avanzado, persistencia, tráfico, agua abierta, cloth, editor, servidor, GPU generalista, migraciones y validación externa. / See the milestone gates.
18. **¿Orden?** PR único → CI y revisión humana → fusión autorizada → verificar main → PR independiente del M1. / Merge the unified PR only after checks and approval, then verify main before M1 work.
