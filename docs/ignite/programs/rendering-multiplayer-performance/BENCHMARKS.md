# Datos / Measurements · Windows · 19–20 Dec 2026

[Equipo / Hardware](BASELINE.md) · [Pruebas / Test matrix](TEST_MATRIX.md) · [Frames CSV](evidence/frames.csv) · [Passes CSV](evidence/passes.csv) · [Server CSV](evidence/server.csv) · [Datos completos / Raw data](evidence)

ES · Todos los tiempos en ms. Percentiles por rango más próximo. Los CSV se regeneran con `node scripts/ignite-summary.mjs`. Campos vacíos indican datos no medidos. Cada JSON identifica el SHA probado salvo tamaños históricos y registros de texto, identificados en la matriz. Los FPS son la inversa del intervalo medio. El techo de rAF ronda 144 Hz. No usarlo para inferir margen de GPU.

EN · Times in ms, nearest-rank percentiles. Regenerate CSVs with the command above. Blank fields are unmeasured. JSON files identify tested commits except historical sizes and text runs mapped by the matrix. FPS is the reciprocal of mean frame interval. rAF near 144 Hz limits interpretation of GPU headroom.

## A ↔ E · Chrome 159 · 1920×1080 Medium

ES · 60 cuadros de calentamiento y 180 muestras. Mismo orden de escenas, coste de simulación fijo. Primero base A (085f079), después candidato E (cb23459). Repetición E→A con el árbol original aislado. GPU P95 cambia de sentido en varias escenas. No hay evidencia consistente de mejora de GPU. Los cuatro ensayos mantuvieron el P95 del intervalo entre 7,0 y 7,1 ms.

EN · Warm up 60 frames and measure 180 with fixed simulation work. Same scene order. First A (085f079) then E (cb23459). Repeat E→A with an isolated baseline. Multiple GPU differences reverse direction. No consistent GPU speedup. Frame interval P95 ranged from 7.0 to 7.1 ms across all four runs.

| Demo | CPU P95 A→E | GPU P95 A→E | GPU P95 E→A | Draws P50 A→E | Triangles P50 A→E |
| --- | --- | --- | --- | --- | --- |
| city | 2.4 → 2 | 4.08 → 4.133 | 3.826 → 4.248 | 140 → 140 | 20908 → 20908 |
| drive | 2 → 1.4 | 4.552 → 2.326 | 4.392 → 4.403 | 335 → 335 | 13528 → 13528 |
| physics | 1.3 → 1.1 | 1.527 → 4.079 | 0.482 → 3.69 | 107 → 107 | 18264 → 18264 |
| obby | 2.1 → 1.1 | 4.335 → 3.308 | 3.979 → 3.879 | 156 → 156 | 4128 → 4128 |
| water | 2.3 → 2.3 | 4.755 → 6.322 | 4.69 → 4.955 | 46 → 46 | 14816 → 14816 |
| materials | 0.8 → 1.2 | 2.33 → 4.996 | 0.792 → 4.189 | 67 → 67 | 116576 → 116576 |
| adventure | 1.9 → 1 | 3.841 → 5.936 | 2.322 → 2.462 | 52 → 52 | 41050 → 41050 |
| vfx | 1 → 1.2 | 1.544 → 2.633 | 0.691 → 0.656 | 6 → 6 | 24 → 24 |

## Pocket Chaos · Chromium 160 · 1280×720

[Base](evidence/pocket-base.txt) · [Candidato / Candidate](evidence/pocket-final.txt) · [HUD A](evidence/pocket-base.jpg) · [HUD E](evidence/pocket-final.jpg)

| Run | FPS A→E | P95 / P99 A→E | Worker A→E | JS heap MB A→E | Main task ms A→E |
| --- | --- | --- | --- | --- | --- |
| Low | 143.82 → 144.05 | 7.1 / 7.1 → 7.1 / 7.1 | 58.3 → 58.2 | 125.1 → 112.6 | 1004 → 833 |
| High 1 | 144.10 → 144.05 | 7.1 / 7.1 → 7.1 / 7.1 | 60.0 → 60.1 | 113.8 → 114.3 | 1002 → 796 |
| High 2 | 144.09 → 144.13 | 7.1 / 7.1 → 7.1 / 7.1 | 59.8 → 60.0 | 124.8 → 131.7 | 1107 → 884 |

ES · Tres reproducciones cortas por versión. En High 2 subió el heap observado. El tiempo Worker no incluye la latencia del dispositivo o de presentación. No hay un P50 bruto del duelo en este script.
EN · Three short playbacks per build. Observed heap rose in High 2. Worker time excludes device and display latency. The duel script omits raw P50.

## B · Nexus · Aster

ES · DPR 1. Los dos perfiles ligeros usan viewport 1280×720. El resto usa el tamaño de pantalla indicado. 45 cuadros de calentamiento y 90 de prueba, sin adaptación. La carga es loadEventEnd, incluye variación de caché y excluye parte del calentamiento. La medición es corta y con cámara fija. No certifica 60 FPS sostenidos en movimiento.

EN · DPR 1. Both lightweight profiles use a 1280×720 viewport. Other viewports match the reported buffer. Warm up 45 frames, measure 90 without adaptation. Load is loadEventEnd, affected by caches and excluding part of warmup. This short fixed-camera sample cannot certify sustained 60 FPS in motion.

| Preset | Buffer | FPS | Frame P50 / P95 / P99 | CPU P95 | GPU P95 | Draws | Triangles | RT MiB | Load |
| --- | --- | ---: | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| potato | 832x468 | 143.954 | 6.9 / 7.1 / 7.2 | 1 | — | 211 | 98220 | 0.0 | 433.5 |
| low | 1088x612 | 144 | 6.9 / 7.1 / 7.1 | 1.5 | 3.862 | 213 | 98224 | 12.7 | 72.6 |
| medium | 1920x1080 | 143.954 | 6.9 / 7.1 / 7.1 | 1.4 | 3.509 | 215 | 98228 | 59.3 | 381.7 |
| high | 1920x1080 | 143.977 | 6.9 / 7.1 / 7.2 | 1.8 | 4.263 | 217 | 98232 | 61.3 | 111.7 |
| high | 2560x1440 | 143.977 | 6.9 / 7.1 / 7.2 | 1.6 | 4.243 | 217 | 98232 | 109.0 | 112.4 |
| ultra | 2560x1440 | 144 | 6.9 / 7.1 / 7.2 | 1.8 | 3.774 | 218 | 98234 | 109.0 | 123 |
| extreme | 3840x2160 | 137.868 | 6.9 / 7.2 / 14 | 2 | 7.811 | 220 | 98238 | 245.2 | 113.1 |

ES · [Efectos aislados](evidence/chrome-effects.json) a 720p, 60 muestras tras 45 cuadros por configuración. AO y bilateral P95 GPU 0,045 y 0,112, extracción y bloom 0,031 y 0,087. FXAA 1,801, SSR 2,171, bruma 1,234, desenfoque 1,084, enfoque 0,998, grano 1,171, viñeta 1,147, aberración 0,065, contornos 2,301. Varios superan el presupuesto. Los percentiles de pasadas no se suman. Las etiquetas indirect y shadow apagan ese componente, mirror activa el plano y ldr usa RGBA8.

EN · Isolated 720p effects above use 60 samples after 45 warmup frames per configuration. GPU P95 exceeds the budget for several passes. Avoid summing individual percentiles. indirect and shadow disable the named feature, mirror enables the plane and ldr selects RGBA8. [Light sweep](evidence/chrome-lights.json) at 1080p High, 1→2→4→8→16→32→16→8→4→2→1, measured GPU P95 3.40→3.70→3.95→4.72→3.62→3.72→3.56→3.69→3.42→2.76→2.30 ms. GPU clocks were uncontrolled.

ES · Barrido de luces en ambos sentidos con frecuencias de GPU sin fijar. [Pérdida de contexto](evidence/chrome-visual.json) hasta evento de restauración en 211 ms en estación y 215 ms en galería, después se verificaron 20 cuadros. Forzar un byte de presupuesto produjo cero bytes de destinos y render directo.
EN · Context recovery events took 211 ms at the station and 215 ms in the gallery, followed by 20 checked frames. A one-byte budget triggered direct rendering with zero target bytes.

## C · Servidor / Server · loopback

| Clients | Duration | Tick P50 / P95 / P99 | Max tick | RTT P95 | RX / TX MB | Peak RSS MiB | Dropped ticks |
| ---: | --- | --- | ---: | ---: | --- | ---: | ---: |
| 32 | 6 s | 1.948 / 2.628 / 3.183 | 3.236 | 5 | 0.275 / 15.655 | 65.9 | 1 |
| 64 | 6 s | 3.670 / 8.973 / 12.008 | 12.298 | 20 | 0.550 / 31.150 | 75.8 | 0 |
| 128 | 6 s | 7.572 / 12.769 / 19.403 | 20.209 | 27 | 1.100 / 62.971 | 94.4 | 0 |
| 256 | 6 s | 12.754 / 28.813 / 34.545 | 39.148 | 61 | 2.030 / 118.793 | 137.7 | 0 |
| 32 | 60 min | 1.843 / 4.516 / 7.306 | 62.368 | 9 | 165.884 / 9477.430 | 182.9 | 0 |

ES · Clientes y servidor comparten proceso, 30 Hz, replicación 20 Hz, salas de 32, movimiento sintético, sin solver de mesa. Se excluye un segundo de calentamiento. CPU y RSS incluyen clientes. Se suman bytes JSON, sin cabeceras. [Ráfaga](evidence/load-burst.json) hasta 128. Al abrir 256 simultáneos se produjo ECONNREFUSED antes de guardar una fila. [Grupos de 32](evidence/load-wave.json) consiguieron abrir 256, con P99 superior a 33,33 ms. A 32 hubo un tick descartado en la serie corta. [Una hora](evidence/hour.json) a 32 completó 108.000 ticks, nueve por encima de presupuesto, cero errores o cierres observados y 2.304.000 cuadros recibidos. Sin garantía de capacidad estable a 256.

EN · Clients and host share one process, 30 Hz simulation, 20 Hz replication, 32 per room, synthetic motion, no table solver. Exclude one second of warmup. CPU and RSS include clients. Bytes count JSON payload only. The first burst failed at 256 concurrent opens with ECONNREFUSED after 128 succeeded. Waves of 32 reached 256 but missed the P99 budget. One tick was skipped in the short 32-client test. The one-hour run completed 108,000 ticks with nine overruns and 2,304,000 received frames, zero observed errors or closes. Capacity at 256 remains unproven.

## D · CPU, ciudad y paquetes / CPU, city and packages

ES · [Microprueba Node](evidence/cpu.json), 3 calentamientos y 12 muestras. Crear 1000 cajas y agruparlas, matrices directas y repetir la ruta original dio medianas 3,555 → 0,328 → 3,515 ms. La cifra anterior de 3,28 ms del título de 9717843 correspondía al ensayo preliminar. A 10.000, 39,853 → 2,905 → 41,618. Registrar 100.000 escalares pasa de 0,171 a 1,686 ms. 250.000 entidades activas cuestan 55,524 ms P50 y 500.000 partículas simuladas 9,740 ms. No implica que se dibujen.

EN · Three warmups and 12 samples per Node microbenchmark. At 1,000 boxes, build then batch, direct matrices and original again gave 3.555 → 0.328 → 3.515 ms medians. The earlier commit subject used a preliminary 3.28 ms result. The 10k run gave 39.853 → 2.905 → 41.618. Profiling 100k scalar writes increased the median from 0.171 to 1.686 ms. 250k active entities took 55.524 ms and simulating 500k particles took 9.740 ms, excluding rendering.

| City · 1080p | Windows | Min FPS | Worst frame | Worst transition | Peak bodies / geometries | Max JS heap MB |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| [A](evidence/travel-base.json) | 60 × 15 s | 143.65 | 41.6 | 7.2 | 109 / 34 | 51.13 |
| [Trace](evidence/travel-trace.json) | 120 × 15 s | 132.52 | 41.6 | 33.1 | 109 / 34 | 51.25 |
| [Repeat](evidence/travel-repeat.json) | 60 × 15 s | 140.92 | 55.5 | 20.5 | 109 / 34 | 52.83 |

ES · Cero errores de página y sin tiempo de simulación descartado. La traza registró generación máxima 3 ms, activación 24,5 ms coincidente con fixed de 25,9 ms hacia 66,4 s y render inicial de 317,9 ms. La repetición sin traza también empeoró. Se solaparon otras cargas locales, incluidas pruebas de navegador. Sin marcas de GC o frecuencias no se puede atribuir causalidad. La mejora de preparación no elimina los picos.

EN · No page errors or discarded simulation time. Trace peaks reached 3 ms generation and 24.5 ms activation near a 25.9 ms fixed step at 66.4 s, with a 317.9 ms initial render. Untraced repeat also regressed. Other local loads including browser tests overlapped. Missing GC markers and clock data prevent causal attribution. Faster setup has not eliminated spikes.

ES · Suma de chunks gzip de [siete paquetes A](evidence/sizes-base.json) y [E](evidence/sizes-final.json), en bytes. Visual 135863→136180, city 1798272→1799240. Los siete crecieron entre 264 y 968 bytes. En los [nuevos ejemplos](evidence/starters.json) multiplayer usa 2917 y prediction 1515. Los totales incluyen imports dinámicos, con costes reales de red dependientes del uso.

EN · Gzipped chunk totals grew by 264–968 bytes in all seven comparisons. Visual and city totals appear above. New multiplayer and prediction starters use 2917 and 1515 gzip bytes. Totals include lazy chunks. Transfer sizes depend on runtime use.

## Q · Visibilidad y texturas / Visibility and textures · 9147fc8

[Chrome](evidence/gpu-chrome.json) · [Firefox](evidence/gpu-firefox.json) · [WebKit](evidence/gpu-webkit.json) · [Fallo inicial / First failure](evidence/gpu-initial.json)

ES · Prueba sintética WebGL2 640×360. Dieciséis grupos con 16 rectángulos por grupo, cuatro consultas conservadoras por cuadro, 30 cuadros de preparación y 60 muestras por variante. El primer intento con cambios locales sobre 80b3694 comprobaba solo false y no ocultó nada. El navegador devolvía 0. Se conservó la muestra fallida. Tras corregirlo los tres motores omitieron los grupos esperados sin ocultar ninguno visible. Revisión nueva al cambiar de cámara.

EN · Synthetic 640×360 WebGL2 scene with 16 groups of 16 rectangles, four conservative queries per frame, 30 warmup and 60 measured frames per variant. Initial uncommitted changes on 80b3694 checked only false and missed numeric zero. The failed run is retained. All three engines then skipped the expected groups without false negatives in this workload. A camera change increments the revision.

| Chrome | Geometry draws P95 off → on | CPU submission P95 off → on (ms) |
| --- | --- | --- |
| Open | 256 → 256 | 0.3 → 0.6 |
| Interior | 256 → 64 | 0.2 → 1.1 |
| District | 256 → 128 | 0.1 → 0.4 |
| Teleport | 256 → 256 | 0.1 → 0.6 |

ES · Las llamadas de geometría excluyen la pared y hasta cuatro envolventes. La CPU incluye consulta y envío de candidatos. El sobrecoste desaconseja activar esta ruta por defecto. Un atlas rojo de 512², diez niveles mip incluidos, usó 1398100 bytes de RGBA8 o 174776 de BC1. Tras calentar, Chrome tardó 1,2 y 0,6 ms en enviar RGBA frente a 0,9 y 0,4 con BC1. Un píxel de control por carga verificó el color fuera del bucle de visibilidad. Los datos se generaron en memoria. No miden descarga, tiempo de GPU, memoria total ni fidelidad de texturas reales. Sin archivos KTX2 o codificador Basis local y con la CSP de Nexus que bloquea WASM, se deja la transcodificación para un ensayo separado.

EN · Geometry counts exclude the wall and up to four bound draws. CPU covers visibility and candidate submission. Leave this path off by default given the measured overhead. The generated red 512² atlas with ten mips used 1,398,100 bytes RGBA8 or 174,776 BC1. Warm Chrome submission took 1.2 and 0.6 ms for RGBA versus 0.9 and 0.4 ms BC1. A sampled pixel verified color outside the query loop. This measures neither transfer over the network, GPU duration, total memory nor fidelity on real textures. No local KTX2 fixtures or Basis encoder were found. Nexus CSP blocks WASM. Transcoding remains open.
