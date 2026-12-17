# 03 · Cuellos de botella y riesgos

El orden se refiere al impacto observado en la ruta afectada. Un pico en el clic, una espera de captura y una carga por imagen no se suman. Las prioridades se aplican al tiempo real.

## 1 · Duración de las subidas parciales en Firefox · P0

**Reproducido en Firefox 162 de Playwright en Windows.** La prueba general `quick/break` dio P50 de 403 ms por imagen completa, 376 ms de vista y 1 ms de simulación. La captura adicional atribuyó 221 ms a llamadas de textura en esa imagen. Fue el motivo de un control emparejado con ventana idéntica más corta y más activa. No comparar sus medianas como si fueran el mismo conjunto de frames.

`src/reality/view/uniforms.ts:112–127` usa `addUpdateRange` por fila. En `node_modules/three/src/renderers/webgl/WebGLTextures.js:923–952` r187 configura `UNPACK_ROW_LENGTH` y los desplazamientos por rango, pasando el array completo como argumento de cada `texSubImage2D`. Esto **no significa que se suban los 32 MiB a la VRAM en cada llamada**. El área lógica es una fila. La forma del argumento y el estado de desempaquetado sí son importantes.

| Prototipo de transporte del mismo campo | Llamadas P50 | MiB lógicos P50 | Dentro de texSubImage2D P50/P95 | Vista CPU P50/P95 | Intervalo P50/P95 |
|---|---:|---:|---|---|---|
| Firefox, ruta de Three | 97 | 3,03 | 512 / 938 | 520 / 944 | 551 / 975 |
| Firefox, vista de una fila | 97 | 3,03 | 3 / 4 | 7 / 9 | 14 / 23 |
| Firefox, repetir vista al final | 97 | 3,03 | 3 / 4 | 7 / 9 | 14 / 16 |
| Firefox, campo entero | 1 | 32 | 11 / 12 | 18 / 20 | 31 / 37 |
| Chrome, ruta de Three | 97 | 3,03 | 0,4 / 0,7 | 3,5 / 4,6 | 6,9 / 8,9 |
| Chrome, vista de una fila | 97 | 3,03 | 0,4 / 0,7 | 3,6 / 4,4 | 6,9 / 7,6 |
| Chrome, campo entero | 1 | 32 | 7,5 / 12,8 | 10,6 / 18,6 | 11,4 / 19,7 |

[Firefox](evidence/firefox-rows-1920.json) y [Chrome](evidence/chrome-rows-1920.json), 3 × 35 tras 15, ms. [Código de la prueba](lab/instrument.mjs), función `transfer`. Se limita la vista con `subarray`, se pone el salto de filas a cero y se restaura. El control de campo completo limpia rangos antes del envío. Mismo solver y misma secuencia por repetición. En los 24 finales, la copia GPU leída por shader coincide byte a byte con la CPU por hash y el framebuffer coincide entre rutas del mismo navegador. Errores GL cero. No se compararon todos los estados intermedios ni se determinó el mecanismo interno de copia, validación o IPC del navegador.

**Recomendación.** Reproducir primero en Firefox estable con interfaz y en la ruta real de juego a 1024. Diseñar un adaptador de subida visual que entregue vistas acotadas o staging por bandas contiguas. No interceptar métodos GL en producción, no parchear node_modules. Evaluar la API pública de copia de texturas de la versión instalada, incluyendo sus copias implícitas. Alternativa, textura temporal de bandas con ancho y altura explícitos y copia al destino ya inicializado. Probar actualización completa solo sobre un umbral medido por plataforma. Respetar inicialización, contenido fuera de rangos, restauración de estado, cambios de resolución y pérdida de contexto. Rechazar si introduce esperas, altera memoria física o perjudica Chromium. La variante de fila aún supera 16,67 ms P95 en una pasada.

## 2 · Bloqueo al disparar · P0 de integración

`engine/game-engine.ts:203–232` llama sincrónicamente a `PhysicsPort.simulate`. `reality/game-physics.ts:47–104` crea mundo y campo, avanza hasta reposo, genera eventos y clona el resultado. [Ensayo aislado](evidence/chrome-cpu-1920.json) tras dos calentamientos, doce tiros por caso. P50 de 4,4 ms con una bola, 21,0 en rotura de duelo y 34,1 con giro. Picos de 5,4/23,5/37,5 ms. Es una ráfaga por tiro. El coste continuo de reproducir a 60 Hz en estos tres casos dio P95 ≤0,1 ms por avance o frame sin tick. En la aplicación distribuida se midieron 50,0 y 49,3 ms en el primer clic de run con 16 bolas, interfaz y traza. La diferencia no aísla UI. El callback de rAF usa el tiempo desde el fotograma anterior, de modo que un bloqueo puede adelantar la primera porción de playback. Medir tick inicial y audio en el prototipo.

Probar partición cooperativa con el mismo paso o Worker del solver existente, medir inicio, serialización, cancelación, tiempo de respuesta y continuidad del bus. No acelerar reduciendo iteraciones ni publicar resultados parciales. Si se mueve a Worker preservar orden, versión, tabla inmutable, rechazo de respuestas obsoletas, flujo CPU rival, Skip y guardado. Necesita acuerdo sobre el puerto síncrono.

## 3 · Trabajo textil fijo incluso cuando casi no cambia la imagen · P1

`coverage.ts:133–357` limpia arrays, visita hasta 20.301 esquinas y 20.000 celdas, construye máscaras y estadísticas y agrupa descriptores. Incluso `Texture Only` limpia y procesa contactos antes de salir. `fibers.ts:87–129` empaqueta y marca subida por imagen con geometría. [Control inmóvil](evidence/chrome-controlled-1920.json) en Chrome con el reloj congelado a 0,1 s. Vista CPU P50 por repetición 2,9/3,1/2,9 ms frente a 1,1/1,2/1,2 con plan precalculado y las mismas 177.240 cintas. P95 de intervalo 7,4 frente a 7,5 ms. La muestra de tráfico pasó de un envío de 1 MiB a ninguno. El prototipo demuestra margen de CPU y transporte en estado invariable. No acredita más FPS ni invalidación correcta en movimiento.

En modo orbital se usan 598.080 B de 1.048.576 reservados. En las [270 imágenes de la serie orbital](evidence/chrome-core-1920.json), preparar el plan consumió 2,0 ms de CPU en la mediana. Empaquetar los descriptores consumió 0,2 ms en la mediana y 0,3 ms en P95. En macro se usan 2.048 de 8.192. En zonas Low se usan 8.992 de 16.384, más 324.816 B de `layoutTex`, aunque solo hay 2.318 cintas. En esas zonas el plan costó 1,4 ms en la mediana. Priorizar suprimir trabajo completo subpíxel antes del empaquetado. El campo físico debe seguir activo.

## 4 · Trabajo de cintas en macro y coste de superar una tanda · P1

[Análisis del shader](04-TEXTILE-RENDERING.md). 466.996 instancias y 15 llamadas en macro. En la sonda de 1280 × 720, 77.892 descartan antes del final y 233.449 más terminan con ancla fuera de clip. Una parte puede contribuir con la punta. La región GPU pasa de 0,42 ms en orbital a 2,09 ms en macro en el ensayo por pasadas. Carga tanto geométrica como de fragmentos plausible y sensible a variantes. No hay contadores que prueben saturación del VS o del rasterizador. El caso `chunk` viola 60 FPS y usa solo cuatro draws textiles. El presupuesto actual limita una tanda y permite acumular segundos en Full. El extremo es deliberado, fuera de las prioridades jugables.

## 5 · Escalabilidad y mantenimiento

| Evidencia | Clasificación | Acción |
|---|---|---|
| 100k puntos de 4/32 px en un lote, P50 GPU 0,171/1,731 ms | Demostrado en prototipo, riesgo de fill al crecer | Presupuestar cobertura y mezcla además de cantidad. [VFX](05-VFX-AND-PARTICLES.md). |
| Actualización de 32 kB vacíos y `shift` en Dust, `Cloth.contact` y `World.emit` crean objetos | Tráfico comprobado, impacto de GC no demostrado | Evitar marcas redundantes. La traza de Chrome contiene tres MinorGC de 0,502–0,734 ms. Perfilar asignaciones antes de generalizar pools. |
| Mapa de sombra y polígonos estáticos se mantienen en macro, 45 llamadas de sombra | Medido, coste ordinario menor que las cintas macro en esta serie | Validar invalidación selectiva y sectores. No retirar sombras. |
| La configuración gráfica escribe `hz/iterations` y los presets textiles cambian muestreo y resolución físicos | Cambio experimental de trayectorias comprobado | Separar dominios antes de automatizar. No aplicar al mundo autoritativo. |
| La restauración recarga el sandbox y reinicia el mundo | Pérdida de tiro reproducida. Juego probado solo en aiming | Acordar alcance RNF-20. Probar pérdida durante reproducción y restaurar recursos sin tocar estado. |
| Entradas independientes, caches, bucles y escenas ocultas | Riesgo al remontar, no fuga demostrada | Mantener una vista por documento y explicitar propiedad en [06](06-RENDERING-OPTIMIZATION.md). |

No se justifica reescribir el renderer, reemplazar el solver, implementar instancing de fibras por segunda vez, convertir todas las bolas a un lote o eliminar diagnósticos. La mayoría de las imágenes ordinarias en el equipo C con Chromium ya cumplen el objetivo de intervalo de 60 Hz en estas ventanas.
