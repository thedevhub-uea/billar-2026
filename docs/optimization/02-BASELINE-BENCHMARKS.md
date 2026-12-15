# 02 · Línea base reproducible

15-12-2026 · SHA `9412be008959870ce24d5ed6cbade7ae259dc59f`. Datos locales en [evidence](evidence/). Separar juego distribuido, banco de módulos, prototipos y mediciones históricas.

## Equipo y diseño del ensayo

Equipo C. Windows 10.0.26340 reportado por Node, i7-10700K, 34.222.280.704 B de RAM visibles (31,87 GiB), NVIDIA GeForce RTX 3060 Ti, controlador 32.0.16.1088, refresco reportado por CIM 143 Hz. Chrome 159.0.8154.58 y Edge 160.0.4443.13 indican ANGLE D3D11 sobre la 3060 Ti y WebGL 2. Firefox de Playwright 162.0 expone «GTX 980 … or similar» y D3D11, identificación enmascarada. No asumir otra GPU física ni afirmar un backend concreto más allá de lo observado. En las series de hardware no se forzó rasterización por software ni se desactivó vsync. Headless, DPR 1. No se controlaron temperatura, carga externa ni frecuencia dinámica. No confundir cadencia del navegador con presentación en pantalla.

1. [entries.mjs](lab/entries.mjs) sirve `dist` por intercepción dentro de un contexto desechable. Sin servicio externo, SW ni sesión. Mide los intervalos rAF de la aplicación viva y recoge una traza CDP filtrada sin contenido de usuario. Ventana 1920 × 1080. Juego 940 × 570 CSS, 658 × 399 internos. Sandbox 1920 × 1080 iniciales. Tiro real de run con potencia 0,8 desde la UI. La semilla de la partida la genera la aplicación. Una observación por navegador, sin calentamiento controlado.
2. [run.mjs](lab/run.mjs) compila con Vite en memoria los módulos actuales, sin escribir dist. [instrument.mjs](lab/instrument.mjs) instancia View y World sin DOM de paneles, audio ni callbacks de partida. Usa `club`, duelo de 10 bolas salvo `all16` y `run-break` con 16. Studio salvo Vintage. Rig home de 4,56 m, macro de tejido de 16 mm o contacto de 17 mm. Ángulo 0, potencia 0,8, giro 0 salvo pruebas indicadas. Medium y paño Realistic salvo controles. Simula 1/60 s por imagen, independiente del tiempo de pared, a 0,01× en `slow` tras 0,2 s. `spin` inicia una bola a (1,0 y 0,4) m/s en XZ y 90 rad/s en Y. `moving` y `all16` inician velocidades de 0,3 m/s con dirección por ID. Los casos con tiros siguen avanzando durante calentamiento.
3. En los JSON de series, vectores en orden **P50, P90, P95, P99, [P99,9 si N≥10.000], N**, rango más cercano superior en muestras agregadas. Unidades ms salvo conteos. `frame` es tiempo de pared entre retornos de envíos de imágenes completas con rAF y esperas, `fps` es imágenes/s por duración agregada. `runs` registra duración, intervalo de calentamiento entre primer y último retorno y medianas de intervalo, CPU de vista, planificación y GPU. `sim` mide avance y estímulos de prueba. `cpu` mide tiempo de llamada de View incluyendo plan y posibles esperas del navegador. `plan` y `pack` son subconjuntos, `uploadMs` mide preparación CPU. La resolución temporal puede redondear a cero.
4. GPU usa [EXT_disjoint_timer_query_webgl2](https://registry.khronos.org/webgl/extensions/EXT_disjoint_timer_query_webgl2/) sin anidar, consulta disponibilidad en rAF posterior, invalida lo pendiente ante disjoint y descarta muestras incompletas. Hasta 32 pendientes, 120 rAF de drenaje. Sin `finish` ni readback en series cronometradas. Los datos válidos incluyen posibles huecos de alimentación y planificación del driver. GPU total alrededor de View puede incluir esperas entre comandos. No sumar CPU a GPU, restar medianas para inferir etapas ni inferir latencia de entrada a fotón. En Firefox no hay temporizador, se conserva null. No hubo consultas disjoint registradas en las series publicadas. Una primera prueba de pasadas falló con GL 1282 por restaurar envoltorios en orden incorrecto. Se descartó y repitió tras restaurar en orden inverso.
5. `passes` rota sombra, composición, cintas, paño y bolas por imagen. `isolate` suma consultas por draw de la región seleccionada. Medir por separado evita atribuir al juego el coste de envolver cada llamada. `stats` es la última imagen medida, `info`, `totals` y `passes` son de **otra** imagen instrumentada fuera del cronómetro. `tex` registra ancho/alto/formato/tipo y veces. `descriptors` indica bytes usados y reservados. Contadores de búfer son `bufferSubData`. El paso adicional para inventario emite tandas seguidas, sin cronometrarlas.
6. [probes.mjs](lab/probes.mjs) incluye pruebas de formatos, simulación y capturas. Las lecturas de píxeles y el recuento experimental del VS ocurren fuera de la medida. `rows` mide CPU dentro de `texSubImage2D` del campo, no el bus, guarda el primer recorrido y verifica después el framebuffer RGBA8 y el campo RGBA32F completo mediante SHA-256. `slice` y `reverseSlice` son dos repeticiones de la misma técnica antes y después de los controles.

## Datos principales

[Core a 1080p](evidence/chrome-core-1920.json). Chrome, 3 × 90 tras 25 imágenes por repetición. `game` modela ajustes del juego en canvas a pantalla completa con target 1344 × 756. Los tiempos de mundo y vista son P50. FPS redondeados. Las colas P99 son descriptivas con N pequeño.

| Caso | FPS | Intervalo P50 / P95 / P99 | Sim | Vista CPU | Plan | GPU P50 / P95 |
|---|---:|---|---:|---:|---:|---|
| Low | 143,9 | 6,9 / 7,3 / 7,7 | 0,0 | 0,9 | 0,0 | 6,40 / 7,29 |
| Low zonas | 144,0 | 6,9 / 7,3 / 8,6 | 0,0 | 2,4 | 1,4 | 6,73 / 7,16 |
| Medium solo material | 143,9 | 6,9 / 7,5 / 9,0 | 0,0 | 1,0 | 0,0 | 6,63 / 7,37 |
| Orbital | 143,4 | 6,9 / 7,4 / 10,2 | 0,0 | 3,1 | 2,0 | 5,49 / 6,76 |
| Macro | 144,0 | 6,9 / 7,3 / 8,2 | 0,0 | 2,3 | 1,6 | 4,30 / 7,04 |
| Contacto | 144,0 | 6,9 / 7,3 / 8,1 | 0,0 | 2,4 | 1,6 | 3,80 / 7,18 |
| Rotura | 141,6 | 6,9 / 7,9 / 10,3 | 0,4 | 3,7 | 2,0 | 4,05 / 6,60 |
| Seguimiento | 143,7 | 6,9 / 7,4 / 9,2 | 0,3 | 2,9 | 1,7 | 6,19 / 7,71 |
| Alternar cámara | 143,4 | 7,0 / 8,3 / 11,0 | 0,1 | 3,0 | 1,8 | 4,65 / 8,48 |

La cadencia se agrupa en 6,9–7 ms. El orden a veces se invierte entre GPU de escena completa y coste de una región. La mediana GPU del control Low por repetición fue 3,69, 3,86 y 6,79 ms. No deducir de esta tabla que añadir geometría acelera el render. Usar región, control emparejado, colas y comparaciones visuales.

| Serie | Hallazgo |
|---|---|
| [Chrome distribuido](evidence/chrome-entries.json) y [Edge distribuido](evidence/msedge-entries.json) | Primer `click()` hasta retorno 50,0 y 49,3 ms con trazado. Chrome 49.945 µs en EventDispatch. En 180 rAF de playback, P95 7,6 ms en Chrome. En sandbox Medium/Realistic 16 bolas, P95 rAF 8,3 y 8,1 ms. `trace` conserva evento, inicio relativo y duración en µs y subtipo, solo ≥1 ms o GC. |
| [Edge](evidence/msedge-quick-1920.json) y [Firefox](evidence/firefox-quick-1920.json) | 3 × 60 tras 15. Edge P95 Low/orbital/macro/rotura 7,5/7,5/7,4/7,9 ms. Firefox 32/160/166/1.019 ms, rotura 2,17 imágenes/s. Comparación de transporte en [03](03-BOTTLENECK-ANALYSIS.md). |
| [1080p](evidence/chrome-scale-1920.json), [1440p](evidence/chrome-scale-2560.json), [4K](evidence/chrome-scale-3840.json) | 3 × 60/45/35 tras 20/15/12. P95 orbital 7,4/8,1/7,2 ms, macro 7,3/7,5/7,6 ms. En 4K Ultra solo material, escala 1,35 y MSAA 4, GPU P95 9,23 ms. High y Ultra cambian varios factores, no son pruebas de escala pura. |
| [Control congelado y 16 bolas](evidence/chrome-controlled-1920.json) | 3 × 90 tras 25. Reutilización del plan 3,0 → 1,2 ms CPU P50. `all16` P95 8,2 ms de intervalo, 1,1 de simulación. `run-break` P95 7,7 y 1,1 ms. `macro-contact` en esta serie desactiva contacto analítico como control de iluminación. |
| [Tandas](evidence/chrome-segment-1920.json) | 3 × 60 tras 15. Full 0,02 sin LOD, 64.447 instancias, intervalo P95 7,9. A 0,6 con 3 tramos, 1.933.543 y dos tandas, intervalo P50/P95 20,8/21,6 y GPU P50 8,25 ms. Cambian densidad y tandas simultáneamente. |
| [SwiftShader](evidence/chrome-software-640.json) | Control de software explícito en Chrome, Vulkan SwiftShader, 640 × 360 CSS, target Low 448 × 252, 2 × 8 tras 4. Medianas de intervalo 186,3 ms sin cintas y 189,4 ms con zonas. Funciona, sin fluidez jugable. No extrapolar a GPU. |
| [Serie continua](evidence/chrome-long-1920.json) | 100 de calentamiento, 10.500 imágenes, 72,99 s, 143,85 imágenes/s. Intervalo P50/90/95/99/99,9 de 6,9/7,2/7,4/8,4/13,5 ms. Una rotura seguida de reposo. No certifica estabilidad térmica. |

## El dato del M2

[Origen, líneas 31–45 y 121–133](../origin/BENCHMARKS.md). El MacBook Air M2 de 16 GiB usó Brave headless Chromium 158, ANGLE Metal, build de desarrollo, 1280 × 800, MSAA 4, mapa 2048, esferas 96, reflejos dinámicos, 1440 Hz y cinco iteraciones, 16 bolas y cuatro en movimiento. Full Unrestricted 460, 5 tramos, sin ajuste de tanda, 4096 × 2048. Una imagen en 24,3396 s, GPU acumulada 15,7098 s. Otra etapa cita 27,38 s. El ensayo de integración posterior compara dos mesas con una pasada por modelo y no repite ese extremo. Scripts y ficheros crudos citados allí no están en este checkout.

**Reproducción parcial en C.** [Tres imágenes independientes](evidence/chrome-history-1280.json), mismo tamaño y ajustes principales, cuatro velocidades deterministas propias y rack de World. Cada caso precalienta 12 imágenes Adaptive y recién entonces configura Unrestricted. Hasta último envío 9,328 / 8,973 / 8,967 s, hasta disponer de consultas 9,335 / 8,980 / 8,973 s, sumas de temporizador 8,506 / 8,484 / 8,468 s. En cada una, 1.271 consultas válidas y tandas, 1.278 draws textiles, 1.482.384.097 candidatas enviadas, 14.823.840.970 triángulos de fibras. [Sondeo previo 1280 × 720](evidence/chrome-research-1280.json) de 9,043 s hasta envío. Sin FPS sostenidos, equivalencia de software, comparación de velocidad entre chips ni evidencia de optimización. Se reproduce la contabilidad y se confirma que completar toda la mesa es trabajo de investigación.

## Cómo repetir

Desde raíz en PowerShell con Node 24, pnpm 10, Chrome y Edge instalados. Las herramientas de Playwright quedan en temporal. Cada ejecución sustituye solo su salida homónima, así que para comparar dos revisiones guardar los resultados en carpetas separadas. Evitar otras cargas GPU y ejecutar una serie cada vez.

```powershell
pnpm install --frozen-lockfile --ignore-scripts
npm install --prefix "$env:TEMP\pocket-audit-tools" --no-save --ignore-scripts --no-audit --no-fund playwright-core@1.66.0
$env:PLAYWRIGHT_BROWSERS_PATH="$env:TEMP\pocket-audit-tools\browsers"
node "$env:TEMP\pocket-audit-tools\node_modules\playwright-core\cli.js" install firefox
$lab="docs/optimization/lab"
node "$lab/entries.mjs" chrome
node "$lab/entries.mjs" msedge
node "$lab/run.mjs" chrome core 1920 3 90 25
node "$lab/run.mjs" chrome cpu
node "$lab/run.mjs" chrome test
node "$lab/run.mjs" chrome software 640 2 8 4
node "$lab/run.mjs" chrome visual 1280
node "$lab/run.mjs" chrome controlled 1920 3 90 25
node "$lab/run.mjs" chrome segment 1920 3 60 15
node "$lab/run.mjs" chrome passes 1920 3 100 25
node "$lab/run.mjs" chrome isolate 1920 3 40 15
node "$lab/run.mjs" chrome vfx 1920 3 70 20
node "$lab/run.mjs" chrome scale 1920 3 60 20
node "$lab/run.mjs" chrome scale 2560 3 45 15
node "$lab/run.mjs" chrome scale 3840 3 35 12
node "$lab/run.mjs" chrome long 1920 1 10500 100
node "$lab/run.mjs" chrome soak 1920 60 480 80
node "$lab/run.mjs" msedge quick 1920 3 60 15
node "$lab/run.mjs" firefox quick 1920 3 60 15
node "$lab/run.mjs" chrome rows 1920 3 35 15
node "$lab/run.mjs" firefox rows 1920 3 35 15
```

Solo en equipo con margen de memoria y GPU para investigación, `node docs/optimization/lab/run.mjs chrome research 1280 1 1 12` ejecuta una imagen y `node docs/optimization/lab/run.mjs chrome history 1280 1 1 12` ejecuta tres con altura 800. Tope de espera 120 s por imagen y cancelación al perder contexto. No usar estos casos como puerta de fluidez.

Argumentos de las series generales en orden de navegador, suite, ancho CSS, repeticiones, imágenes medidas y calentamiento. `cpu`, `test`, `visual` y extremos fijan su propio protocolo. `PW_CORE` permite indicar ruta absoluta al módulo en otros sistemas. `SHOW_BROWSER=1` solicita ventana para validación manual. No mezclar resultados headed y headless.
