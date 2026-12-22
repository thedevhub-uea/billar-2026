# Presupuestos / Budgets

## 2026-12-21 · [Pocket Chaos · Entrega web y servicio](programs/pocket-chaos-production-readiness/BENCHMARKS.md)

ES · Separar tiempo de mantenimiento, trabajo del solver y cadencia de navegador. Los deltas de campos conservan la precisión del estado oficial.

EN · Separate maintenance, solver work and browser cadence. Field deltas preserve official state precision.

### Histórico / Historical

## 2026-12-20 · [Pocket Chaos · alpha.4](programs/pocket-chaos-multiplayer-stability/BENCHMARKS.md)

ES · Distinguir tiempo de trabajo, intervalo entre ticks y espera hasta la reproducción. El informe separa RSS, muestras por efecto, entregas incrementales, cambios de escena y tamaños iniciales y totales. No extrapolar la microprueba de partículas a los FPS del juego.

EN · Separate processing time, tick intervals and playback latency. The report distinguishes RSS, per-effect samples, incremental sends, scene changes and initial and total bundle sizes. The particle microbenchmark does not predict game FPS.

## 2026-12-20 · [Nexus · alpha.3](programs/rendering-multiplayer-performance/BENCHMARKS.md)

ES · Usa las comparaciones de los mismos ocho escenarios y la serie inversa. Se separan costes de CPU, consultas GPU y tiempo de cuadro.

EN · Compare the same eight scenes in both orders. CPU, GPU queries and frame intervals are reported separately.

ES · Objetivos propuestos, sujetos a mediciones. A 60 Hz cada cuadro dispone de 16,67 ms. Reservar 4 ms de CPU para el paso físico típico, 2 para animación e IA, 2 para streaming, 1 para partículas y 0,5 para audio. En GPU asignar 3 ms a sombras, 1 a reflejos y 2 a postprocesado. Son presupuestos iniciales independientes. CPU y GPU pueden solaparse.
EN · Proposed targets, not pass results. At 60 Hz budget 16.67 ms per frame. Aim at 4 ms typical physics CPU, 2 animation and AI, 2 streaming, 1 particles and 0.5 audio. Initial GPU allowances are 3 ms shadows, 1 reflections and 2 post. Measure before enforcing.

|Demo|Objetivo / Target p95|Límite propuesto / Proposed guard|
|---|---:|---|
|Physics|16.67 ms|1000 active bodies, fixed 60 Hz synthetic tier|
|Obby|16.67 ms|200 draws|
|Drive|16.67 ms|400 draws, 10-car CPU test|
|Water|16.67 ms|128² CPU field, 65² lab|
|Materials|16.67 ms|100 draws, 2500 blades|
|Adventure|16.67 ms|100 draws, 230 trees|
|VFX|16.67 ms|3×20000 primary slots|
|City|16.67 ms|250 draws at initial view, radius 2|
|Pocket Chaos|33.33 ms low|Identical break digest. Keep fiber presets intact.|

ES · El único umbral gráfico automático de esta tabla es el de la vista inicial de ciudad. En equipos limitados prueba minimal y 30 Hz de presentación. Para integrada moderna apunta a 60 Hz y para RTX 3060 Ti a 60–120 Hz con pruebas sostenidas. No se valida una familia de dispositivos con una sola máquina.
EN · Only the initial city draw budget is a hard browser assertion. Select a manual preset before profiling. Adaptive resolution is opt-in. It needs timer queries, filters GPU time, waits 45 samples between changes and avoids lowering scale on CPU-dominated frames. Compare [measurements](BENCHMARKS.md) at fixed settings.
