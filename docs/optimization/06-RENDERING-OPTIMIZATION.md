# 06 · Escena, iluminación y ciclo de imagen

## Radiografía instrumental

Una imagen adicional tras la serie `core` a 1920 × 1080, Studio, 10 bolas, sin MSAA en el target. Se distinguen las pasadas internas y grupos de dibujo. Datos de [Chrome](evidence/chrome-core-1920.json). Las columnas son llamadas / triángulos, incluyendo sombras y composición.

| Grupo | Orbital | Macro de tejido | Contacto |
|---|---:|---:|---:|
| Mapa de sombra | 45 / 441.472 | 45 / 441.472 | 45 / 441.472 |
| Entorno, mesa, redes y otros | 44 / 459.378 | 26 / 408.756 | 24 / 396.232 |
| Bolas en color | 10 / 55.040 | 0 / 0 | 1 / 5.504 |
| Paño base | 1 / 1.166 | 1 / 1.166 | 1 / 1.166 |
| Fibras | 2 / 1.063.440 | 15 / 2.801.976 | 16 / 3.302.688 |
| Polvo y composición | 2 / 2 | 2 / 2 | 2 / 2 |
| Total | 104 / 2.020.498 | 89 / 3.653.372 | 89 / 4.147.064 |

En orbital se recorrieron 140 nodos, 110 meshes, 49 referencias de material y 99 de geometría, incluidas invisibles. En la imagen se observaron 37 secuencias contiguas de material, 16 llamadas a `useProgram`, 290 setters de uniforms, 148 llamadas a `updateMatrix` y 146 a `updateMatrixWorld`. Son invocaciones, sin asumir matrices distintas o bytes uniformes. Three registró 56 geometrías, 16 texturas y 15 programas en ese punto de la secuencia. Vintage orbital dio 110 llamadas y 2.870.078 triángulos. La caché incluye equipamiento visitado. No sumar nodos y recursos como si todos fueran visibles. La métrica `info.frame` avanza por render y no cuenta imágenes.

[Consultas de región](evidence/chrome-passes-1920.json), 60 muestras por región, ms P50. No sumar medianas de imágenes distintas. El tiempo de GPU puede incluir burbujas, especialmente entre llamadas pequeñas.

| Escena | Sombra | Base textil | Cintas | Composición |
|---|---:|---:|---:|---:|
| Texture Only | 0,335 | 0,137 | — | 0,404 |
| Orbital | 0,199 | 0,133 | 0,420 | 0,383 |
| Macro | 0,226 | 0,346 | 2,087 | 0,720 |
| Contacto | 0,294 | 0,188 | 1,481 | 0,706 |
| Vintage orbital | 0,346 | 0,238 | 0,400 | 0,463 |

## Decisiones para cada etapa

- **Iluminación.** `model.ts:155–235` precalcula un entorno PMREM del estudio, añade hemisférica, direccional con PCF y luz de recorte. `baize.ts:91–130` calcula dos penumbras analíticas de bolas, ambientación, taco, bordes y bocas. `resin.ts` aproxima reflexiones con niveles y recorridos de hasta 16 bolas. El suelo tiene oclusión aproximada. No hay SSAO de pantalla. Conservar señal de altura del contacto. No duplicar sombras analíticas ni proyectar sombras por partícula.
- **Sombra.** Incluso en macro aparecen 45 llamadas. Probar primero congelar el mapa en pausa y en reposo verificable, invalidando por pose y visibilidad del taco, bolas, bolsas, equipo, luz y cutaway. En movimiento comparar mapa completo con separación de estáticos y dinámicos, contabilizando memoria y mezcla de profundidades. El P50 bajo no justifica aún otra pasada ni reducir a ciegas 1024. Rechazar si pierde alineación, penumbra o P95.
- **Modelos.** `model.ts:132–154` combina por material y desindexa, sacrificando granularidad del frustum y reutilización de vértices. `table.ts:192–248` ya lo aplica. Probar sectores de mesa para macro con curvas y tapas intactas, comparando pérdidas de batching. Reindexar solo si posición, normal, UV y costuras coinciden. El coste fijo del decorado importa más en encuadres estrechos. `wear.ts:211` usa planos de cinta de 120 × 56 segmentos, candidatos a detalle por proyección si se conserva la presión. `basket.ts:63–88` ya evita recomputar redes dormidas. Medir aparte cuando hay bolas en bolsa.
- **Bolas.** Tras `View.apply` comparten esfera, pero se crean 16 geometrías iniciales y en cambios se llama a dispose varias veces para la esfera compartida anterior. Conservar mallas individuales mientras la cota sea 16 y el ahorro medido no pague modificar IDs, reflejos, picking y depuración. Si cambia, ensayar [InstancedMesh](https://threejs.org/docs/pages/InstancedMesh.html) con ID, orientación y atlas existentes. BatchedMesh merece prueba solo para muchas mallas distintas con material común. La extensión [multi_draw](https://developer.mozilla.org/en-US/docs/Web/API/WEBGL_multi_draw) es opcional, no elimina trabajo por vértice.
- **Texturas.** `resources.ts:9–73` crea atlas de números 2048², grano RGBA 512² mipmapped trilineal y pátina 1024². CanvasTexture usa repetición y solicita anisotropía 8. `model.ts:20–46` usa madera y piedra 1024², cuero 512², cuerda 256² y reutiliza mapas como relieve y rugosidad. `wear.ts:23–28,146–151` añade RGBA 2048 × 1024. El atlas 2048² RGBA8 costaría 16 MiB de nivel base y ≈21,33 con mipmaps completos. Verificar tope del driver. KTX2/Basis es interesante para arte estático distribuido, de escaso valor inmediato para mapas generados al arrancar. Arrays requieren formatos y dimensiones homogéneos. Atlas con padding para confeti, espacio lineal para datos.
- **Programas.** Conservar uniforms para opciones frecuentes. Ensayar `compileAsync` con configuración de luces definitiva y con [soporte de Three](https://threejs.org/docs/pages/WebGLRenderer.html) en primer acceso a Vintage/VFX. Distinguir descarga, creación del material, compilación y primera presentación en frío. No precalentar todo ni multiplicar variantes sin traza que lo justifique.

## Postprocesado

`post.ts:10–125,156–238,252–374` ya fusiona la mayor parte del trabajo en un quad. Color RGBA16F si es renderizable según extensión, si no RGBA8, más profundidad. Se intersectan muestras compatibles de color y profundidad. La pasada inicial puede incluir resolve MSAA. La continuación reutiliza color y profundidad sin borrar. El blending intermedio de fotografía usa un segundo objetivo sin profundidad, con hasta 48 muestras Halton por defecto. Mirar el resultado tras la muestra final, no cada llamada como foto independiente.

| Componente | Dónde y cuánto | Prueba decisiva |
|---|---|---|
| DOF | 32 vecinos con color y profundidad si círculo >1 px. En orbital con DOF, quad 0,365 ms P50. | El foco automático puede evitar gran parte del bucle. Forzar foco de primer plano en macro, medir porcentaje desenfocado. Ensayar media resolución con reconstrucción por profundidad y borde de blanca. |
| Motion blur | Reconstrucción de posición por profundidad, hasta 16 bolas y 12 muestras para desplazamientos ≥0,75 px. Quad orbital con movimiento 0,420 ms. | Comparar el mismo instante y velocidad, evitar la rama en reposo, pausa y cámara lenta inapreciable. Verificar halos. |
| Microsombras | 4/8/12 muestras de profundidad con descarte por escala, distancia y altura. `macro-noMicro` también modifica sombreado local. | Medir variante de solo post con `micro.z=0`. Probar región delimitada por tiles y caída suave. No atribuir el delta del quad entero a esta función. |
| AA y composición | MSAA 0/2/4 según soporte más filtrado textil. Exposición, curva film, viñeta, conversión y ruido en la misma salida. | Aislar resolve en captura del driver. Comparar AA y escala por movimiento a frecuencia igual. No hay TAA ni LUT independiente. |
| Bloom, aberración, AO de pantalla, grading independiente | Ausentes como pasadas. El modo cine mueve la cámara. | Sin ahorro atribuible. Activación por evento con región y resolución limitadas si en el futuro se incorporan. |

A 1080p, una estimación con 8 B de color y 4 B de profundidad da 23,73 MiB sin MSAA o 118,65 MiB con resolve + 4 muestras, más 15,82 MiB si acumula. A 4K multiplicar por cuatro. Ultra con entrada 4K escala a 5184 × 2916, alrededor de 865 MiB en ese modelo a 4×. No son mediciones de VRAM y dependen de la estrategia del driver. La estimación de `metrics.ts` trata acumulación como si también tuviera profundidad. Excluye PMREM, sombras y buena parte de la escena. Reutilizar objetivos, limitar tamaño y evitar reasignar durante cada rAF. Basta una secuencia explícita con lecturas, escrituras, invalidez y propiedad definidas. Posponer un render graph hasta tener varias ramas temporales con vidas incompatibles.

## Ciclo, estado y recursos

Mantener ticks fijos y subdivisiones. Si se interpola, conservar dos poses resueltas y SLERP visual, nunca devolver posiciones interpoladas al solver. En modo jugable limitar a una tanda y degradar trabajo visual antes del envío. En captura bloquear sobre snapshot y preservar la semántica de avance. El sondeo `clientWaitSync(...,0,0)` no mide GPU. Distinguir error WAIT_FAILED de señal y cancelación. Las consultas y lecturas para diagnóstico de asignación no deben entrar en el camino común.

En reposo invalidar por control, recuperación, contactos, deformación, partículas activas, audio, depuración o resize. No dormir tras comprobar solo velocidad lineal. La UI de métricas llama a `Cloth.measure` y recorre celdas activas al abrir paneles. Conservar su frecuencia separada. Reutilizar temporales de cámara, huellas y eventos solo si perfiles de asignación lo justifican.

`View.dispose` cancela, libera target principal, quad y renderer y fuerza pérdida de contexto. Faltan rutas explícitas de propiedad para la escena completa, blend, mapas, PMREM, cachés ocultas, consultas pendientes y tacos retirados. `App` escucha pérdida y recarga. `mountReality` se desmonta en pagehide no persistente. El bucle externo vive hasta salir del documento. Los 30 alternados de calidad, equipo y cámara estabilizaron los contadores en 101 geometrías, 27 texturas y 24 programas. No prueban el desmontaje de múltiples escenas. Antes de soportarlo, detener rAF, observadores y listeners, liberar recursos una vez por propietario, eliminar consultas y cerrar audio. Probar restauración sobre el mismo estado, detectar shaders inválidos y restaurar el modo seguro. No confundir caché intencional con fuga.
