# Rendimiento medido / Measured performance

17-12-2026 · [Protocolo de medición actual / Current benchmark protocol](integration/PROTOCOL.md). Usar IGNITE_REPORT_DIR con un destino nuevo para conservar la serie del 16. / Set a fresh output directory to avoid overwriting the following historical records.

2026-12-16 · Windows 10.0.26340 · Intel Core i7-10700K · NVIDIA GeForce RTX 3060 Ti 32.0.16.1088 · pnpm 10.0.0 · Node 24.14.0

## Reproducción / Reproduction

ES · Desde la raíz en PowerShell, con el árbol limpio. Los comandos de informe sustituyen los resultados locales. Usa una copia si deseas conservarlos. Comprueba el adaptador de cada JSON. La última serie requiere Windows con D3D11 y Chromium completo.
EN · Run from a clean checkout in PowerShell. Reporting replaces local results. Keep a copy and verify the actual adapter in each file. The last two test runs target Windows D3D11 with full Chromium.

```powershell
pnpm install --frozen-lockfile
pnpm exec playwright install chromium firefox webkit
pnpm bench:ignite
pnpm prepare:labs
$env:IGNITE_REPORT='1'
pnpm test:labs
$env:IGNITE_D3D='1'
pnpm test:labs
$env:IGNITE_PROFILE='1'
pnpm test:labs
Remove-Item Env:IGNITE_PROFILE,Env:IGNITE_D3D,Env:IGNITE_REPORT
```

## CPU

ES · [Base](reports/baseline.md) en 5580c53 y [segunda serie](reports/cpu.md) en f61c091. Para repetir la base usa el script de 5d58f0d con el código original y el argumento `baseline` en un checkout separado. Saque club/duel con ángulo 0, potencia 0,8 y efecto cero. Tras 4 calentamientos, 20 ejecuciones de la simulación completa pasaron de 38,7733 a 39,4386 ms de mediana (+1,72 %) y de 39,9721 a 41,8046 ms de p95. Mismo SHA-256. Es un caso reproducible, insuficiente para inferir causalidad o paridad de todas las jugadas.
EN · To repeat the baseline, run the script from 5d58f0d against the original code with the baseline argument in a separate checkout. Identical break result. Median was 1.72% slower in this sample. Compare [base samples](reports/baseline.json) and [CPU samples](reports/cpu.json). These are complete shot simulations, unrelated to display FPS. f61c091 precedes the kinematic trigger fix. None of the synthetic CPU tiers exercise those triggers.

|Trabajo / Work|p50 ms|p95 ms|
|---|---:|---:|
|10,000 transforms + entities|3.0663|6.1487|
|1,000 awake contacts|1.7881|2.1896|
|10 vehicles|0.0684|0.1242|
|50,000 particles|1.0706|1.1026|
|128² water|0.4340|0.4619|
|64² terrain generation|1.9999|2.5420|
|Sector row|0.7226|0.7851|

ES · El muestreo anterior de ce2b4ec dio 40,6045 ms para el saque y unos 1,61 ms para 10 000 transformaciones. Hay variación entre corridas. Repetir en procesos separados antes de cambiar los [presupuestos](PERFORMANCE.md). La prueba de matrices de vegetación excluye rasterización.
EN · An earlier run at ce2b4ec reported about 1.61 ms for 10,000 transforms. Repeat in fresh processes before changing budgets. Matrix generation excludes rasterization. See the [actual workloads](../../tests/ignite/bench.ts) for sizes and iteration counts.

## Vista inicial / Initial view · 5825895

ES · Cada nombre abre la captura de Chromium por software. Cada cifra de FPS enlaza la muestra ordenada. Mismo perfil medio WebGL 2, DPR 1, ajuste automático desactivado. Las tres primeras columnas usan 960×540, 4 intervalos de calentamiento y 20 medidos. Chromium 160.0.8195.19 usa SwiftShader. Firefox 162.0 y WebKit 27.2 en Windows enmascaran sus identificadores. No se verificaron una GTX 980 ni un dispositivo Apple.
EN · Demo links show software Chromium screenshots. Each FPS links to the sampled frame intervals. First three columns are short compatibility checks at 960×540. GPU labels on Firefox and WebKit cannot identify distinct hardware. D3D11 uses Chromium 160 on the RTX at 1920×1080 with 60 warmup and 300 sampled intervals, medium preset and fixed DPR 1. Last four columns apply to D3D11 only. Start is the first frame marker from navigation on the local server.

|Demo|SwiftShader|Firefox|WebKit|D3D11|p50 / p95 / p99 ms|Calls|Triangles|Start ms|
|---|---:|---:|---:|---:|---:|---:|---:|---:|
|[adventure](reports/screenshots/chromium-adventure.png)|[12.24](reports/browser/chromium-adventure.json)|[143.99](reports/browser/firefox-adventure.json)|[64.52](reports/browser/webkit-adventure.json)|[143.98](reports/browser/d3d-adventure.json)|6.9 / 7.1 / 7.1|52|41050|273.5|
|[city](reports/screenshots/chromium-city.png)|[11.22](reports/browser/chromium-city.json)|[143.99](reports/browser/firefox-city.json)|[64.52](reports/browser/webkit-city.json)|[143.97](reports/browser/d3d-city.json)|6.9 / 7.1 / 7.1|140|20980|1071.7|
|[drive](reports/screenshots/chromium-drive.png)|[17.14](reports/browser/chromium-drive.json)|[143.99](reports/browser/firefox-drive.json)|[64.52](reports/browser/webkit-drive.json)|[143.97](reports/browser/d3d-drive.json)|6.9 / 7.1 / 7.1|335|13528|240.7|
|[materials](reports/screenshots/chromium-materials.png)|[16.44](reports/browser/chromium-materials.json)|[143.99](reports/browser/firefox-materials.json)|[63.69](reports/browser/webkit-materials.json)|[143.99](reports/browser/d3d-materials.json)|6.9 / 7.0 / 7.1|67|116576|316.5|
|[obby](reports/screenshots/chromium-obby.png)|[21.82](reports/browser/chromium-obby.json)|[143.99](reports/browser/firefox-obby.json)|[62.50](reports/browser/webkit-obby.json)|[143.99](reports/browser/d3d-obby.json)|6.9 / 7.1 / 7.1|156|4128|310.6|
|[physics](reports/screenshots/chromium-physics.png)|[35.29](reports/browser/chromium-physics.json)|[143.99](reports/browser/firefox-physics.json)|[61.35](reports/browser/webkit-physics.json)|[143.98](reports/browser/d3d-physics.json)|6.9 / 7.0 / 7.1|107|18264|395.1|
|[vfx](reports/screenshots/chromium-vfx.png)|[54.56](reports/browser/chromium-vfx.json)|[143.99](reports/browser/firefox-vfx.json)|[64.10](reports/browser/webkit-vfx.json)|[143.99](reports/browser/d3d-vfx.json)|6.9 / 7.0 / 7.1|6|24|122.4|
|[water](reports/screenshots/chromium-water.png)|[11.32](reports/browser/chromium-water.json)|[143.99](reports/browser/firefox-water.json)|[64.72](reports/browser/webkit-water.json)|[143.99](reports/browser/d3d-water.json)|6.9 / 7.0 / 7.1|46|14816|269.2|

ES · FPS = cantidad de intervalos × 1000 / suma en ms. Percentiles por rango superior. El límite observado ronda 144 Hz. Los intervalos de requestAnimationFrame incluyen esperas de presentación. Cada fila D3D dura unos 2,08 s. El contador de triángulos excluye puntos y las cifras de memoria de Three son recuentos de recursos.
EN · Percentiles use nearest rank. Presentation limits these short samples near 144 Hz. Frame intervals include scheduling. Three counters are resource counts, not bytes. Points are excluded from triangles. No cross-machine ranking.

ES · Al agrupar edificios por sector bajaron las llamadas de la vista urbana de 719 en 47f44a5 a 141 en e724497 y 140 en la muestra final. SwiftShader dio respectivamente 12,50, 11,65 y 11,22 FPS. No se observó ganancia de FPS. Son muestras cortas. El tiempo de inicio y la matriz de pruebas de la GPU real se miden por separado.
EN · Sector batching reduced city draw calls by about 80.5%. The short software runs did not show an FPS improvement. No equivalent D3D baseline was recorded. Do not mix software and hardware timings.

## Recorrido continuo / Continuous travel · 7d5170d

ES · Misma máquina y parámetros D3D11. Al menos 60 ticks de calentamiento. Entrada real de teclado E y W. Se mantuvo la simulación en tiempo real con presentación activa y sin intervención. Distancia por desplazamiento Z de cámara. Las rutas cortas exploran el radio y la larga mide continuidad.
EN · Same hardware and D3D11 settings. After at least 60 warmup ticks, press E and hold W. The real-time run samples resource counts every five seconds. Sector counts are initial windows only. Hysteresis retains some neighbors in motion. Distance is camera Z displacement. Shorter paths have different observation windows.

|Radio / Radius|Initial sectors|Frames|Seconds|FPS|p95 ms|Distance m|Max bodies|Max geometry|Max calls|
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
|[1](reports/travel-1.json)|9|720|5.001|143.98|7.0|61.3|102|28|114|
|[2](reports/travel-2.json)|25|8640|60.006|143.99|7.0|1584.4|108|34|130|
|[4](reports/travel-4.json)|81|720|5.000|143.99|7.0|63.7|102|34|145|

ES · A radio 2 se ejecutaron 3.601 ticks, sin descarte del reloj. Ningún intervalo superó 16,67 ms. Esto solo describe los timestamps de rAF registrados. No se midió memoria total del proceso, latencia de entrada ni saturación.
EN · Radius 2 delivered 3,601 fixed ticks and zero dropped simulation seconds. No recorded rAF interval exceeded 16.67 ms. The timestamps cannot certify every displayed frame, input latency or absence of leaks. The saturation point is unknown.

## Agua / Water · 7d5170d

ES · [Mediciones](reports/water-passes.json) en el tick 60 congelado. Se cambia una combinación de PCF y entorno por bloque. Cada bloque tiene 30 cuadros de calentamiento y 240 renderizados. Se recuperaron 239 consultas GPU asíncronas por variante. Las consultas restantes se descartaron al terminar el bloque. Sin discontinuidades del temporizador.
EN · Freeze the same Water Lab frame and measure all four switches in sequence via EXT_disjoint_timer_query_webgl2. CPU submission is wall time around render. Environment means a prefiltered studio map. No planar reflection pass. Sequential order may affect these single-run comparisons.

|PCF|Environment|Calls|CPU submit p50 ms|GPU p50 ms|GPU p95 ms|GPU p99 ms|
|---|---|---:|---:|---:|---:|---:|
|false|false|24|0.30|0.838|3.672|5.544|
|false|true|24|0.30|0.938|3.892|5.764|
|true|false|46|0.40|2.381|3.745|4.588|
|true|true|46|0.40|2.552|3.818|4.759|

## Consumidores / Consumers

ES · [Compilación](reports/consumers.json) y [arranque](reports/startup.json). Suma de JS sin comprimir. Las líneas totales incluyen controles y presentación. Compilación Vite sin el tiempo de TypeScript. Un contexto nuevo por aplicación, una observación hasta el siguiente rAF tras detectar el canvas del motor. Puede incluir trabajo de arranque del navegador y no mide la primera interacción.
EN · Totals include scene code, UI and any actor helpers. Bundler timing excludes type checking. Startup measures one navigation per project, up to the frame opportunity after the engine canvas is detected. No absolute first-paint or human productivity claim.

|Project|Scene lines|Total TS lines|Build ms|JS bytes|Startup ms|
|---|---:|---:|---:|---:|---:|
|physics|69|239|231|4910718|135.6|
|obby|80|349|172|4926776|129.7|
|adventure|74|343|168|4937294|139.0|
|drive|66|335|156|4911559|134.9|
|city|184|453|158|4937061|125.1|
|first|15|15|189|4891509|223.2|

ES · La física opcional supone aproximadamente 1,67 MB gzip en el build conjunto. El navegador no solicita ese chunk en materiales y VFX. La distribución de cada consumidor físico lo incluye. Las cifras dependen de la versión y del entorno de compilación.
EN · The physics chunk costs about 1.67 MB gzip in the combined labs build. The material and VFX pages avoid requesting it. Each standalone physics project still includes it. Vite reports large chunks. See [SDK migration](MIGRATION_GUIDE.md).
