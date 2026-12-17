# 07 · Calidad adaptativa y compatibilidad

## Frontera de seguridad

Separar configuración de partida, calidad de representación y controles de laboratorio. Hoy `reality/config.ts:1–55` une escala, MSAA, esfera, sombra, reflexión, número de motas, Hz e iteraciones. `View.apply` propaga los dos últimos y `App.configureFibers` remuestrea la simulación. El motor de partida fija su propio campo y solver. Un controlador automático debe escribir una lista blanca visual y nunca llamar a esos caminos completos. La variable `config.auto` actual controla enfoque. El ajuste `optimize` modifica tamaño de tanda según tiempo hasta señal, no calidad global.

## Perfiles de diseño, sin cambios aplicados

| Perfil futuro | Base y margen visual | Regla de uso |
|---|---|---|
| Performance | Low actual, tapete procedural dinámico, sombra 512, sin MSAA de target, tiza y señal principal | Fallback inicial. Permitir detalle macro solo por petición. Conservar historia y fricción. |
| Balanced | Escala hasta 1, sombra 1024, tramos 1–2 donde sean resolubles y control de AA | Priorizar ritmo, permitir el coste de macro si hay margen. |
| High / Realistic | Escala 1, sombra 1024–2048, MSAA compatible 0–2, 2–3 tramos y respuesta direccional | Referencia de calidad. Calibrar con 100k–550k en macro, sin exigir un mínimo de cintas en orbital. |
| Ultra | Mayor escala o AA según memoria, 3–5 tramos cercanos y microsombra local | Un único presupuesto de imagen. Evitar pagar a la vez supersampling y MSAA si no hay beneficio demostrado. |
| Automatic | Envolvente del perfil elegido, con tope manual y preferencias accesibles | Se inicia conservador, mide y ajusta solo efectos visibles. Mostrar el nivel efectivo. |
| Research | Preservar Extreme, Unrestricted, Custom y Magnified del sandbox con advertencia | Fotografía y diagnóstico. Varias tandas, contador de imagen completa, F8, sin autoajuste jugable ni promesa de FPS. |

Los perfiles gráficos de origen Low/Medium/High/Ultra/Extreme usan escalas 0,7/1/1/1,35/2, AA 0/0/2/4/4, esferas 40/64/96/144/224 y sombras 512/1024/2048/2048/4096. Las frecuencias 480/600/720/960/1440 e iteraciones 3/4/5/7/10 deben conservarse en configuración explícita de simulación. Independizar densidad óptica, geométrica, tramos, distancia, muestras, material, resolución de copia visual, sombras, reserva de VFX, escala interna y de efectos y objetivo de ms. F8 jugable debe conservar el solver. La ruta actual del sandbox puede remuestrear el paño.

## Límites iniciales a refutar

Objetivos provisionales en ms al P95, no tiempos garantizados. El total de GPU es una restricción adicional. Los máximos de CPU y GPU pueden solaparse. La columna de 120 requiere validar de nuevo con presentación real. Base de calibración en [02](02-BASELINE-BENCHMARKS.md) y [06](06-RENDERING-OPTIMIZATION.md).

| Trabajo | 60 Hz | 120 Hz | Justificación |
|---|---:|---:|---|
| CPU de simulación continua | 2,0 | 1,2 | Hasta 1,1 observado P95 en 16 bolas. Tiro síncrono aparte. |
| CPU de plan y descriptores | 2,5 | 1,2 | Orbital actual P95 2,7 de plan. La segunda meta requiere reutilización o recorte. |
| CPU de llamadas de campo | 1,5 | 0,8 | Chrome P95 0,7 en rows. Firefox aún supera este objetivo incluso con vista acotada. |
| CPU de otros envíos, controles, audio y VFX | 5,0 | 2,5 | Reserva por medir en integración. Tope CPU total 11 y 5,7. |
| GPU de escena, bolas y luces, sin mapa ni paño | 4,0 | 2,1 | Reserva conservadora para geometría estática, entorno y reflejos. |
| GPU de sombras | 1,5 | 0,8 | Medianas de región 0,20–0,45, colas variables. |
| GPU del material base | 1,5 | 0,7 | Incluye AO analítica y campo. |
| GPU de cintas | 3,5 | 1,6 | Macro P95 3,26 en passes, 4,74 en isolate. Validar dispersión. |
| GPU de VFX | 1,5 | 0,75 | 25k grandes ya dieron 0,875 P95, 100k superan 2. |
| GPU de post y resolve | 2,0 | 1,05 | Macro, DOF y AA requieren control conjunto. |
| Total GPU y margen de pared | 14 + 2,67 | 7 + 1,33 | Reservar margen para variabilidad y composición del navegador. |

El límite por draw depende del tamaño de bloque y capacidad, por tanda de `floor(7.000.000/(s+1) × ajuste)`, por pasada de la suma de lotes y por imagen de todas las pasadas y muestras. En tiempo real exigir una tanda. Un millón a cinco tramos son 12 millones de posiciones y 10 millones de triángulos. El mismo recuento a uno son 4 y 2 millones. No adoptar 0/50k/250k/1M como garantía. Ensayar esos escalones junto a los recuentos medidos de 102.338 y 466.996. En cada dispositivo ajustar un modelo no negativo por variante con intercepto, llamadas, posiciones, triángulos y área cubierta estimada. Si los factores están correlacionados usar tablas de coste por tramo y clase de cobertura. Validar en cámaras reservadas. Cobrar el coste P95 de cada grupo antes de admitirlo y reservar lo esencial para los demás subsistemas.

## Bucle propuesto

1. Registrar cada imagen terminada, tiempo de envío desglosado, CPU de simulación, GPU por consultas válidas asíncronas y espera real. Identificar configuración e imagen de cada consulta. Excluir cambio de pestaña, pausa, recompilación, carga y foto del aprendizaje sostenido, conservar sus picos en telemetría.
2. Ventana inicial de dos segundos y ≥60 observaciones. Comparar P50 y P95 con techo de etapa e intervalo de refresco observado. Si P95 excede objetivo durante dos ventanas o se agota el presupuesto antes del envío, bajar un escalón de la etapa responsable. Ante varias imágenes >2× objetivo, usar suelo temporal conservador. Si la pantalla es de 60 Hz no inferir saturación a partir de 16,7 ms de rAF.
3. CPU alta con GPU baja lleva a revisar plan, tráfico o ráfagas. GPU alta en cintas lleva a LOD y tramos. Si predomina fill, reducir cobertura secundaria, microsombra y escala de efecto, después escala interna en pasos de 0,05 con suelo manual. Aplicar cambios de target solo al cerrar imagen. Probar tamaño estable con viewport si la reasignación causa picos. AA y sombras cambian con menor frecuencia.
4. Subir un nivel tras cinco ventanas bajo el 75 % del presupuesto de etapa, sin pérdidas de cadencia. Esperar al menos 5 s entre cambios, invalidar historial incompatible, prohibir el rebote inmediato al perfil que falló. Sin timer GPU utilizar CPU, duración completa y una perturbación reversible de una sola variable. No diagnosticar GPU por descarte. Nunca compensar con el reloj de simulación.

## Capacidades y rutas seguras

En las [pruebas locales](evidence/chrome-test-1920.json), [Edge](evidence/msedge-quick-1920.json) y [Firefox](evidence/firefox-quick-1920.json), los formatos RGBA8/16F/32F admitieron adjunto completo, clear y lectura y muestreo nearest/lineal de una transición binaria. El ensayo solicita extensión de color float y filtrado float y comprueba el resultado en otro framebuffer. No implica compatibilidad de mezcla, MSAA o coste idéntico. En C se registraron 16.384 de lado máximo y 16 unidades de textura de vértice, con intersección 8/4/2/1 para el target probado. Un máximo de dimensiones no garantiza memoria suficiente.

- Detectar WebGL 2, límites de textura, renderbuffer, vértices, uniforms y muestras con el contexto real. Comprobar compilación y FBO tras configurar. Sin WebGL 2, esquema 2D del juego y aviso de sandbox. Sin [color float](https://developer.mozilla.org/en-US/docs/Web/API/EXT_color_buffer_float) usar RGBA8 con prueba de recorte de luces. Para nap se usa texelFetch y mezcla manual, independiente del filtrado lineal. Si falla la textura del campo mantener CPU y usar copia visual más pequeña verificada.
- Sin timer, marcar N/D. Sin información de adaptador no confiar en cadenas. Ante rasterización por software o pérdida, perfil visual seguro con opción explícita de recuperación. Si no cabe MSAA usar intersección inferior y mostrarla. Sin multi_draw conservar lotes actuales.
- Equipo A tiene evidencia histórica, B requiere consultar configuración real de GPU y RAM, D sigue sin medir. Apple Silicon usa memoria unificada. Nunca sumar copias lógicas como VRAM dedicada disponible. Validar Safari real en macOS, WebKit de Playwright solo aporta un control suplementario.
