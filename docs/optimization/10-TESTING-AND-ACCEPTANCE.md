# 10 · Validación y puertas de aceptación

## Cobertura de los escenarios

Los nombres remiten al banco de [02](02-BASELINE-BENCHMARKS.md). Un escenario ejecutado en laboratorio cubre solo las condiciones especificadas. La puerta completa posterior exige comparar dos revisiones con el mismo protocolo y hardware.

| Nº | Escenario y prueba ejecutada | Qué falta como puerta de producto |
|---:|---|---|
| 1 | Reposo `game/texture/still` y rAF de menú | Inactividad prolongada, ahorro sin apagar dinámica |
| 2 | General `orbital/vintage`, ambas mesas | Giros, zoom y transiciones en todas las resoluciones |
| 3 | Una bola `cpu/single`, tiro con potencia 0,25 | Repetir con render y eventos de tronera |
| 4 | Todas en movimiento `controlled/all16` | Solapes, esquinas y redes cargadas |
| 5 | Rotura `break/run-break/entries` | Serie de clics fríos y calientes UI, ambos modos |
| 6 | Seguimiento `follow` y `soak` | Cambios de sujeto, desaparición y rebote |
| 7 | Macro `macro/s1/s2/s3/s5` | Rasantes, Vintage y desplazamiento subpíxel prolongado |
| 8 | Contacto `contact` y capturas emparejadas | Salto y desoclusión en vídeo |
| 9 | Deslizamiento inicial `spin` y pruebas Cloth | Barrido de velocidades con huella referenciada |
| 10 | Giro de 90 rad/s y `cpu/spin` | Variar signo, deslizamiento inverso y salto |
| 11 | Recuperación `visual/wake` | Medir hasta 6τ, memoria migrada y pausas |
| 12 | Contactos simultáneos `game-zones/all16` | Verificar unión de zonas y máscara hasta ID 15 en nuevas variantes |
| 13 | Ritmo 0,01× `slow`, pausa/paso/reanudación en sandbox | Cambios repetidos en pleno contacto, sincronía de audio |
| 14 | Alternancia por frame `switch` | Cuantificar parpadeos con historia y desoclusiones |
| 15 | Cuatro ráfagas por paso `burst` | Combos, multiplicadores y habilidad reales cuando existan |
| 16 | Capacidad 2.000 de Dust y `vfx/isolate` a seis recuentos | Vidas, mezcla, pooling, saturación y estilos definitivos |
| 17 | `combined` macro con 25k puntos de 4 px | Incluir sprites grandes, humo y monedas al mismo tiempo |
| 18 | `test/lifecycle`, 30 cambios Low/Medium, equipo y cámara | 100 ciclos, Extreme controlado, abandono y remontaje |
| 19 | `long` y [60 ciclos activos](evidence/chrome-soak-1920.json) | Sesión térmica de 30–60 min y memoria residente |
| 20 | `soak` 60 cargas de rack, Skip y recarga del panel | Reinicio completo de partida con guardado, CPU y cambios de modo |
| 21 | [Pérdida inducida](https://developer.mozilla.org/en-US/docs/Web/API/WEBGL_lose_context) en ambos documentos, Chrome y Edge | Comparar estado íntegro antes/después, durante playback, en foto y con almacenamiento deshabilitado |

## Qué se ha comprobado

**Física.** [Resultados de solver](evidence/chrome-cpu-1920.json). Semilla `club`, duelo, ángulo cero. Tiro centrado a 0,8 terminó en tick 896 con 37 eventos, giro (0,5 y −0,25) a 0,8 en 1396 con 44 eventos y bola única en 674 con dos eventos. Para cada caso, alternar globals Low/Performance/0 partículas y Ultra/Extreme/150 dio un digest idéntico sobre eventos y estado final. Repetir los ticks a 30/60/144 produjo los mismos hashes de posición y error máximo XZ cero frente al resultado autoritativo en el mismo navegador. Esta sonda usa el solver y la reconstrucción por ticks, no verifica todos los estados intermedios del panel.

El control `perturb` varía deliberadamente los parámetros físicos **como en el sandbox**. Tras 2 s a base Low, la x de la blanca fue 0,270500347 m con campo Performance y 0,269998326 m con Realistic, diferencia aproximada de 0,502 mm. Las seis combinaciones de base y campo produjeron seis hashes distintos. Resultado esperable al alterar el modelo. Prohibir ese acoplamiento en calidad visual automática.

**Función.** [Chrome](evidence/chrome-entries.json) y [Edge](evidence/msedge-entries.json) recorrieron New run → Start round → activar zonas → F8 → Shoot → Skip → pérdida y restauración en aiming → reload. Se mantuvo la fase aiming/run. Sin errores de página. En sandbox, el tiempo quedó fijo en pausa, avanzó 1/60 s al paso y se reanudó. F8 devolvió Texture Only. La pérdida durante un tiro provocó recarga Low/Performance sin stroke. Recuperar contexto no basta para cumplir continuidad del tiro. La preferencia de equipo no equivale al estado de partida. La prueba no verifica audio, cuentas, partida de red ni servicio offline.

**Estabilidad.** Chrome 1080p, 80 imágenes previas y 60 × 480 imágenes de run en 202,83 s de pared, 1/60 s simulado por imagen, contacto en la imagen 90 y vuelta a orbital en 155. La mediana inferior del P95 por ciclo fue 7,7 ms, rango 7,5–9,0 y peor intervalo 26. Ningún error GL. Al cierre de cada ciclo hubo 68 geometrías, 16 texturas, 12 programas, 45.242 celdas, 1.349 tiles de historial y 65 partículas. El indicador aproximado de heap JS osciló entre 85,1 y 155,6 MB decimales, terminando en 97,4 MB. Es una lectura del navegador que incluye el banco. No representa memoria residente, VRAM ni una prueba de ausencia de fugas.

## Control de imagen

[Medidas antes de compresión](evidence/chrome-visual-1280.json), 1280 × 720, a 0,1 s. En los trípticos, izquierda con cintas, centro solo material con idéntico estado, derecha diferencia absoluta de luma con ganancia RGB (12,4,1). General reducida a la mitad para presentación, macro y contacto muestran recorte central 640 × 360 a escala nativa. El original y el control son escenarios actuales, sin implementación de LOD nuevo.

![General y diferencia](evidence/orbital.webp)

![Tejido y diferencia](evidence/macro.webp)

![Contacto y diferencia](evidence/contact.webp)

| Retirar cintas | SSIM medio | Error absoluto medio sobre 255 | Cambio medio con signo | Píxeles con diferencia >2 |
|---|---:|---:|---:|---:|
| Orbital | 0,999996 | 0,00010 | +0,00010 | 22 |
| Orbital Vintage | 0,999998 | 0,00007 | +0,00007 | 6 |
| Macro | 0,281 | 15,007 | +10,951 | 842.849 |
| Contacto | 0,635 | 6,691 | +2,790 | 447.724 |

La medida de zonas de juego se ejecutó en Low, target al 70 % y reescalado al canvas de comparación. Diferencia cero para ese estado puntual. Las repeticiones idénticas resultaron iguales. SSIM simplificado sobre luma de salida, pesos 0,2126/0,7152/0,0722, bloques 8² sin solapar, constantes 6,5025 y 58,5225, varianzas poblacionales. Varía con fase espacial y no cubre cromaticidad, energía HDR ni percepción de movimiento. En macro se aprecia que desaparecen las hebras curvas y aumenta la luminosidad del fondo. La silueta de contacto es especialmente sensible. En general no se distingue el cambio a escala de la lámina. No universalizar la conclusión a 4K, más AA o encuadres más bajos.

![Contacto fijo, salida con deslizamiento y recuperación](evidence/wake.webp)

A 0,10 / 0,38 / 2,88 s en la huella de partida, presión 0,419 / 0,462 / 0,101 e inclinación X 0 / 0,630 / 0,138. Con la bola fuera del punto queda una huella oscura que pierde contraste. En el último instante ocultar la deformación aún cambia 20.343 píxeles en más de dos códigos. Doce desplazamientos de cámara de 2 µm dieron MAE consecutivo 3,24–3,41. El movimiento de la textura contribuye a la cifra. No es una medida pura de shimmer. No se validó todavía una transición híbrida animada.

## Puertas de aceptación propuestas

- **Contrato**. Repetir las semillas anteriores y casos de tronera, salto y redes. Comparar por tick IDs, eventos, velocidades, giro, colisiones y estado de partida, resultados de reglas, combos, puntos y multiplicadores. Igualdad exacta de eventos dentro de cada ejecución de referencia y error XZ ≤10⁻⁶ m en el mismo navegador según RNF-02. Para cambios puramente visuales exigir hashes idénticos. Comparar pausa, Skip, velocidad, reinicio, VFX y restauración. Sin relajar tests ni homologar solo la bola blanca.
- **Rendimiento**. En cada dispositivo registrar SO, alimentación, refresco, DPR, resolución interna, extensiones y SHA. Repetir A/B y B/A tres veces como mínimo, comparar distribución por repetición y ruido térmico. Para validación de entrega usar cinco recorridos de ≥60 s tras ≥10 s de calentamiento. P95 de imágenes completas ≤16,67 ms o ≤8,33 ms en nivel 120, P99 ≤1,5 veces ese límite, ninguna pausa no explicada >50 ms. Medir aparte inicio, clic y recompilación, con objetivo de trabajo continuo de UI por tiro <16,67 ms. Reportar frames perdidos y latencia de presentación reales junto a estas metas. RNF-03 mantiene además el suelo de 30 FPS Low en el aula.
- **Imagen**. Reutilización exacta o transporte deben conservar hashes locales. Para LOD registrar secuencia fija de 240 frames por plano a 60 Hz, zoom de ida y vuelta, dos tintes, presión y recuperación. Tomar referencias densas y compensar movimiento por reproyección válida para analizar residuo temporal. Como alarmas iniciales, SSIM de región <0,98 en orbital, media de luma que cambie más de dos códigos o pico temporal por encima de la dispersión de referencia. Revisar a velocidad real y 0,01× popping, color, brillo, rugosidad, contorno, profundidad, ghosting, moiré, estela, oclusión y desoclusiones. No aceptar una variante solo por SSIM alto. Para macro mantener referencia individual hasta revisión visual conjunta.
- **Recursos**. Tras calentamiento, 100 ciclos sin acumulación de listeners, queries ni crecimiento monotónico de recursos. Medir pendiente de mínimos de heap y memoria de proceso tras colecciones naturales. Investigar tendencia repetida en tres ejecuciones. Restauración sin estado perdido donde lo exija RNF-20. Validar F8 y fallback 2D con WebGL deshabilitado.
- **Herramientas**. Desde raíz ejecutar `pnpm check`, `pnpm format:check`, `python -B -m unittest discover -s scripts` y `node docs/optimization/lab/verify.mjs`. La última valida los JSON y genera [summary.csv](evidence/summary.csv). `active` mide Dust y `info.points` incluye el lote sintético. Las pruebas heredadas cubren contratos, reglas provisionales, física, paño, persistencia, entrada y render legado. No sustituyen la prueba de GPU.

## Cómo cubrir lo que falta

1. **Equipos A, B y D y RNF-10**. Repetir los comandos de [02](02-BASELINE-BENCHMARKS.md) en MacBook Air M2 de 16 GB, MacBook Pro M5 Pro de 48 GB con núcleos verificados y portátil de aula con iGPU. Registrar GPU y memoria con `system_profiler SPHardwareDataType SPDisplaysDataType` en macOS, excluyendo números de serie. Windows/Linux/macOS con las últimas dos versiones de los navegadores objetivo requieren bancos separados. No etiquetar el Firefox de Playwright como versión estable instalada.
2. **Safari real y Firefox estable**. Ejecutar `pnpm dev --host 127.0.0.1` y abrir [la página local](http://127.0.0.1:5173/docs/optimization/lab/browser.html) en primer plano, consultar el puerto indicado por Vite. Ajustar viewport, pulsar Run quick test y guardar mediciones. Registrar manualmente versión y SHA. Esta ruta Vite de desarrollo se comprobó en Chrome, sirve para contraste funcional. Para probar filas en la consola de esa página recién cargada, usar el bloque inferior. En Apple medir presión de memoria del proceso, nunca sumar como VRAM dedicada.
3. **Presentación y GC**. Con Chrome/Edge o Firefox estable sobre el equipo objetivo, abrir `pnpm dev`, entrar en juego y sandbox, grabar con Performance/Profiler 60 s de rotura y cambio a macro. Marcar evento de entrada, ejecución de JS, entrega al compositor y frame presentado. Repetir sin grabador. Para memoria usar capturas de heap después del calentamiento, ciclo 50 y 100, revisar retenedores y separar proceso GPU con administrador del navegador. La latencia hasta luz emitida precisa cámara de alta velocidad o fotodiodo sincronizado. No se puede derivar del rAF headless.
4. **Geometría física de GPU**. Con renderer y controlador que permitan contadores, capturar un frame de `sandbox.html?test=1` tras estabilizar J y otro en macro de tejido. Usar Spector.js para comandos y recursos, y contador de pipeline del proveedor si está disponible para invocaciones VS/PS y muestras. Si no, conservar como N/D. No confundir un draw con fragmentos visibles. Comparar en el banco `s1/s3/s5` y `macro-flat` para aislar sensibilidad.
5. **Sesión prolongada**. `node docs/optimization/lab/run.mjs chrome soak 1920 600 480 80` produce 288.000 imágenes, ≈33 min a 144 Hz, más a frecuencias menores. Guardar evidencia anterior antes de repetir. Repetir también con UI, menús y cambio de equipo. Contrastar pendiente de memoria, P95 por ciclo, temperatura, callbacks y periodicidad de GC.

```js
const probe = await import('/docs/optimization/lab/instrument.mjs');
const options = {suite:'rows', width:innerWidth, height:innerHeight, reps:3, frames:35, warm:15};
const report = {...options, ...probe.init(options), cases:[]};
for (const id of report.list) report.cases.push(await probe.run(id));
console.info(JSON.stringify(report));
```

La lectura de validación del campo exige RGBA32F renderizable. Si falta, limitar la comprobación a imagen y estado CPU e indicar GPU sin verificar. No mezclar JSON manuales con los del verificador, que exige metadatos de revisión.
