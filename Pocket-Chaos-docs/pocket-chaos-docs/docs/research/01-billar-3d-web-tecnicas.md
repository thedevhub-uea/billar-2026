# Estudio 01 — Técnicas de un billar 3D web (bola 8)

> Objetivo: entender, a nivel de arquitectura y técnica, cómo se construye un billar 3D jugable en navegador con física propia, IA, multijugador y una capa de "feedback" visual/sonoro, y extraer de ello patrones reutilizables y oportunidades para nuestro juego.
>
> Este documento describe técnicas con palabras propias; **no contiene código copiado**. Ver la sección *Fuentes y licencia* al final.

---

## 1. Resumen ejecutivo

| Área | Decisión técnica | Por qué importa para nosotros |
|---|---|---|
| Stack | Vite + TypeScript + Three.js, sin motor de físicas externo | Bundle pequeño, control total del "feel" del tiro |
| Física | 2D sobre el plano de la mesa, paso fijo de 1/120 s con subpasos adaptativos | Determinismo → IA y online sin servidor de física |
| Modelo de bola | Velocidad lineal + "velocidad de rodadura" + giro vertical | Permite deslizar→rodar, retroceso, seguir y efecto lateral de forma barata |
| Mesa | Bandas como polilíneas con puntas redondeadas (fillets); troneras como círculos | Rebotes realistas en las bocas sin malla de colisión 3D |
| Reglas | Función pura `(estado, registro del tiro) → resultado` | Reutilizable por la partida, la IA y la red |
| IA | Generar candidatos geométricos → simularlos con la física real → puntuar → ruido gaussiano según nivel; en Web Worker | IA "honesta" y ajustable, sin bajar FPS |
| Online | Firebase RTDB; se envía solo el tiro (vector inicial), cada cliente simula, el tirador publica el estado oficial | Lockstep barato, sin servidor propio |
| Render | PBR con RoomEnvironment (PMREM), SpotLights con sombras suaves, tone mapping Neutral | Colores de bola fieles, aspecto "sala de billar" |
| Rendimiento | Calidad alta/baja por dispositivo, resolución dinámica según FPS, degradación por escalones | Funciona en móvil sin perder el contexto WebGL |
| Juice | Pop-ups con chips de bolas, ondas en la tronera, confeti en canvas 2D, fanfarria sintetizada, cámara PiP de la bola golpeada | Base de la capa dopaminérgica que queremos ampliar |
| Progresión | Skins (mesa, paño, bolas, taco) desbloqueadas por victorias, con prueba en vivo | Bucle de recompensa a largo plazo |

---

## 2. Arquitectura

Separación en módulos con dependencias de un solo sentido:

```
constants  ←  physics  ←  rules
                 ↑          ↑
                 └── ai ────┘   (sin DOM ni Three → ejecutable en Worker)
table / balls / textures / skins   (solo presentación Three.js)
audio   (WebAudio)          net  (Firebase)
main    (escena, input, máquina de estados, HUD, bucle)
```

Claves:
- **Núcleo sin dependencias gráficas** (física, reglas, IA). Es lo que permite correr la IA en un Worker y simular "en seco" miles de tiros.
- **Máquina de estados del turno**: `menu → placing (bola en mano) → aiming → charging → rolling → (evaluar) → …`. Todo el input y la UI se decide consultando el estado.
- **Debilidad observada**: el orquestador principal concentra ~2 500 líneas (cámara, HUD, red, IA, efectos). Para nuestro proyecto conviene partirlo desde el principio: `camera/`, `hud/`, `fx/`, `game-state/`, `input/`.

---

## 3. Física

### 3.1 Unidades y geometría
- Medidas reales de una mesa de 9 pies (2,54 × 1,27 m, bola de 57,15 mm). Trabajar en metros hace que los coeficientes de rozamiento tengan sentido físico.
- Física en **2D (x, z)**; la altura solo existe en el render. Simplificación enorme y suficiente para pool (no hay saltos).
- **Bandas**: cada una es un cuadrilátero que se convierte en una polilínea abierta con las dos puntas redondeadas por arcos tangentes (fillet). La bola colisiona contra cada segmento por "punto más cercano del segmento al centro". Las puntas redondeadas son lo que da los rebotes creíbles en las bocas.
- **Troneras**: círculos; la bola cae en cuanto su centro entra en el radio, o si ha atravesado la línea del raíl (red de seguridad contra túneles).

### 3.2 Modelo de la bola (lo más interesante)
Cada bola guarda:
- `v` — velocidad del centro.
- `r` — giro expresado como "la velocidad que tendría si rodase sin deslizar". Si `v == r` la bola rueda; si no, desliza.
- `sw` — efecto lateral (giro sobre el eje vertical).

Integración por subpaso:
1. **Deslizando** (`u = v − r ≠ 0`): el rozamiento µ·g actúa sobre el punto de contacto, frena `v` y cambia `r` 2,5 veces más rápido (relación de una esfera maciza, I = 2/5 m R²). Cuando la diferencia es menor que lo que se corregiría en el subpaso, se iguala analíticamente a `(5v + 2r)/7` (conservación del momento angular respecto al punto de contacto).
2. **Rodando**: deceleración constante + término proporcional a la velocidad (el paño "se hunde" con bolas rápidas).
3. El efecto lateral decae linealmente con el paño.

Esto da gratis: **retroceso** (r opuesto a v), **seguir** (r mayor que v) y la típica trayectoria curva tras el choque.

### 3.3 Colisiones
- **Bola-bola**: masas iguales, impulso en la normal con restitución ~0,95, separación de solape a partes iguales. No transfiere giro entre bolas (simplificación aceptable).
- **Bola-banda**: restitución ~0,78 en la normal; en la tangente un impulso de rozamiento **acotado por Coulomb** que depende de la velocidad lateral y del efecto lateral → el efecto "abre" o "cierra" el ángulo de salida. Además la banda invierte parte del giro de rodadura (golpea por encima del ecuador).

### 3.4 Estabilidad y determinismo
- **Paso fijo 1/120 s** con acumulador en el bucle de render: el mismo tiro da el mismo resultado a 30 o a 144 FPS.
- **Subpasos adaptativos**: ninguna bola avanza más de 0,1·R por subpaso (mínimo 4) → sin tunneling en el saque.
- **Evitar `Math.hypot`**: puede diferir en el último bit entre navegadores; `sqrt(x²+z²)` es exacto IEEE-754. Detalle crítico para el online.
- Posiciones del estado oficial redondeadas (≈1e-6) y aplicadas también en local para que ambos clientes partan de números idénticos.
- La física devuelve **eventos** por paso (choques con velocidad, rebotes, bolas metidas) en vez de llamar a audio/UI → desacopla sonido, reglas y efectos.

### 3.5 Raycast de la guía
Guía de tiro analítica (no simulada): intersección rayo–círculo de radio 2R contra cada bola, o contra la banda si no toca ninguna. De ahí salen: bola fantasma, línea de la bola objeto (dirección de la normal) y línea tangente de la blanca (regla de los 90°). En modo difícil se oculta todo.

---

## 4. Reglas (bola 8)

- Función pura que recibe jugadores, turno, `{primera bola tocada, bolas metidas}`, bolas en mesa antes y si es saque, y devuelve `{falta, recolocar 8, sigue turno, ganador, mensaje}`.
- Faltas: no tocar bola, tocar primero bola ajena (o la 8 con mesa abierta), blanca dentro.
- Regla de la casa parametrizable con una constante (asignar grupo en el saque si entran solo de un tipo).
- La 8 en el saque se recoloca en el punto de pie (o lo más cerca detrás si está ocupado).
- Bola en mano: tras falta, en cualquier sitio; en el saque, solo detrás de la línea de cabecera ("cocina").

**Aprendizaje**: tener las reglas como función pura permite que la IA puntúe tiros con exactamente las mismas reglas y que añadir modos (9 bolas, carambola, modos arcade) sea cambiar una función.

---

## 5. IA por simulación

Pipeline:
1. **Objetivos legales** según grupo.
2. **Candidatos geométricos**: para cada bola objetivo × tronera, se calcula el "punto fantasma" (donde tiene que estar la blanca al impactar), apuntando ligeramente hacia dentro de la boca. Se descartan cortes demasiado finos (coseno < 0,3) y líneas bloqueadas (distancia punto–segmento). Se ordenan por dificultad = distancia total + penalización por ángulo de corte.
3. **Bola en mano**: rejilla de posiciones válidas + posiciones alineadas detrás de cada bola con cada tronera.
4. **Tiros de seguridad**: tocar suave la bola legal más cercana.
5. **Simulación real** de cada candidato en una copia de la mesa y puntuación con las reglas: ganar ±10 000, falta −400, bola propia +100, ajena −80, seguir tirando +60.
6. **Robustez**: los tiros buenos se re-simulan con el ángulo desviado a ambos lados y se promedia con el peor → prefiere tiros que entran por el centro de la boca.
7. **Posición (leave)**: en niveles altos, valora lo fácil que queda el siguiente tiro propio o lo difícil que queda el del rival.
8. **Refinado**: los N mejores se prueban con otras potencias y con seguir/retroceso.
9. **Ejecución humana**: ruido gaussiano (Box-Muller) en ángulo y potencia según nivel; el nivel fácil además elige al azar entre los 3 mejores.
10. Corre en un **Web Worker**; antes cedía el hilo con `setTimeout(0)` entre simulaciones.

Perfiles de dificultad = nº de candidatos, nº de refinados, si valora posición, ruido de ángulo (3° / 0,8° / 0,15°) y de potencia.

---

## 6. Multijugador online

- **Firebase Realtime Database** + auth anónima. Salas con código de 5 caracteres sin ambigüedades (sin 0/O, 1/I) y enlace `?sala=CÓDIGO`.
- **Lockstep de tiro**: quien tira envía solo `{velocidad inicial, giro, efecto, posición de blanca}`; ambos simulan; al terminar, el tirador publica el **estado oficial** (posiciones, turno, grupos, estadísticas) y el otro se ajusta (corrige deriva).
- **Apuntado en vivo**: se emite el ángulo/potencia solo cuando cambia, con limitación de frecuencia; el receptor lo suaviza exponencialmente (`1 − e^(−dt·k)`).
- **Seguridad en reglas de la BD**: solo el jugador cuyo asiento coincide con `state.turn` puede escribir tiro/apuntado/estado; validación de tipos y longitudes; chat con `t === now`; nada fuera del esquema (`$other: false`).
- Presencia con `onDisconnect`, revancha por flags por asiento, chat con burbujas.
- Test de integración con dos clientes contra la BD real.

---

## 7. Render y "look"

- **Mesa procedural**: `ExtrudeGeometry` a partir de `Shape` con agujeros para las troneras; raíles con bisel.
- **Texturas horneadas**: paño (fibra + relieve) y madera generados con ruido fBm en un canvas, pero **pre-generados offline** con un script de Playwright y servidos como WebP → no se calculan en cada visita.
- **Bolas**: textura equirectangular dibujada en canvas (número en el ecuador, franja para rayadas, punto rojo en la blanca para ver el giro). La rotación visual usa el vector de giro real (no la velocidad), así se ve el deslizamiento.
- **Iluminación**: tres SpotLights cálidos sobre la mesa con sombras PCF suaves (la central con mapa mayor), Hemisphere tenue, `RoomEnvironment` vía PMREM para reflejos, niebla que empieza siempre detrás de la mesa (oscurece la sala, no el juego).
- **Tone mapping Neutral** en lugar de ACES: ACES quemaba el amarillo de la bola 1.
- **Guías** con `Line2` (grosor en píxeles) dibujadas por encima de todo.
- **Lámparas** que se desvanecen si la cámara queda encima o demasiado cerca.

### Cámara
- OrbitControls con damping; botones remapeados (izquierdo = jugar, derecho = rotar, central = desplazar), zoom suave hacia el cursor.
- Vistas 3D, cenital 2D y "tras la bola", recordadas en `localStorage`. Encuadre calculado para que la mesa quepa en el hueco libre entre HUD superior e inferior.
- Durante el tiro la cámara sigue suavemente a la blanca.
- **Cámara PiP**: al primer impacto, un recuadro sigue de cerca a la bola golpeada hasta que para o entra (renderiza la escena una segunda vez; se desactiva en calidad baja y se "precalienta" al cargar para evitar tirón).
- Ctrl = puntería fija mientras se mueve la cámara.

### Rendimiento adaptativo
1. Detección de GPU por software (`failIfMajorPerformanceCaveat` + `WEBGL_debug_renderer_info`) y de puntero táctil → calidad baja.
2. Tope de píxeles totales (pixel ratio limitado por presupuesto de memoria).
3. Resolución dinámica: si los FPS < 40 durante dos ventanas, ×0,8; si ≥ 57 sostenidos, ×1,15 (con histéresis de 15 s).
4. En el mínimo, se quitan por escalones: reflejos de entorno → sombras.
5. `webglcontextlost` → guardar calidad baja en `sessionStorage` y recargar.

---

## 8. Audio

- Muestras reales (varias variantes por tipo) elegidas al azar con **±6 % de variación de tono** → no suena repetitivo.
- Volumen por velocidad de impacto con curva perceptual (`v^0,6`).
- En el saque solo suenan los 5 choques más fuertes del paso.
- Sonidos sintetizados con WebAudio: "boing" ascendente que sube un escalón por cada bola metida, trombón triste al meter la blanca, dos notas graves en falta, **fanfarria** de victoria (arpegio de mazo con parciales inarmónicos + acorde final + reverb por convolución con ruido decreciente generado).
- `AudioContext` se desbloquea con la primera interacción; silencio persistente.

---

## 9. Capa de feedback actual ("juice")

| Momento | Feedback |
|---|---|
| Cambio de turno | Banner grande con color del jugador; la guía toma ese color |
| Bola metida | Onda que se expande desde la tronera proyectada a pantalla con el color de la bola (doble si es objeto) + caída animada hacia el centro de la tronera |
| Fin de tiro | Pop-up de cristal con "chips" de las bolas metidas y texto variable: *Dentro / Buena jugada / Limpia*, *Doblete*, *Gran racha* |
| Blanca dentro | Icono + "falta" + trombón |
| Victoria | Confeti en canvas 2D (160 papeles con rotación y "volteo" escalando por `cos`), fanfarria, aviso de skin desbloqueada |
| Reloj de turno | Latido CSS cuando queda poco |
| Accesibilidad | Respeta `prefers-reduced-motion`; vidrio opaco en calidad baja |

Es correcto pero **comedido**: no hay combos persistentes, ni slow-motion, ni partículas 3D, ni shake, ni economía. Ahí está nuestro margen.

---

## 10. Progresión y retención

- Contador de victorias en `localStorage` (solo cuentan vs IA u online).
- Skins de mesa, paño, bolas (clásica, toon, píxel, neón) y taco con umbrales de victorias.
- **Probar antes de desbloquear**: cualquier skin se aplica en vivo sobre la mesa real con la cámara libre → genera deseo.
- Skins "dibujadas" proceduralmente (píxel, puntos, rayas, carbono, galaxia) reutilizando el mismo pipeline de canvas.

---

## 11. Calidad de ingeniería

- TypeScript estricto, CI en GitHub Actions con despliegue a Firebase Hosting y URL de preview por PR.
- Comentarios que explican el *porqué* (p. ej. ACES vs Neutral, `Math.hypot`).
- Sin tests unitarios de física/reglas: **lo añadiremos** (tiros "golden" deterministas son triviales de testear con este diseño).

---

## 12. Qué adoptamos tal cual (como patrón, reimplementado)

1. Física 2D determinista con paso fijo, subpasos adaptativos y modelo `v / r / sw`.
2. Física que emite eventos; reglas como función pura.
3. IA por simulación en Worker con ruido gaussiano por nivel.
4. Lockstep de tiro + estado oficial para online.
5. Calidad adaptativa por escalones y manejo de pérdida de contexto.
6. Texturas procedurales horneadas offline.

## 13. Qué mejoramos

- Partir el orquestador en módulos desde el día 1.
- Tests golden de física y tabla de casos de reglas.
- Transferencia de giro bola-bola (throw) y masse ligero opcional.
- Post-procesado (bloom selectivo, SSAO suave) solo en calidad alta.
- Sistema de eventos de juego (`EventBus`) para que la capa de juice se suscriba sin tocar la lógica.

---

## 14. Propuestas de mecánicas dopaminérgicas para nuestro billar

Principio: **recompensa variable + feedback inmediato + progreso visible + anticipación**. Todo dirigido por eventos de la física/reglas y escalado por intensidad (no todo merece fuegos artificiales).

### 14.1 Momento del tiro (anticipación)
- **Carga con tensión**: el taco vibra y la barra cambia de color al acercarse a la potencia máxima; zona "perfecta" estrecha que, si se acierta, da bonus (*Perfect Shot*).
- **Hit-stop** de 40–80 ms en el impacto taco-bola proporcional a la potencia + leve **camera shake** (amortiguado, desactivable).
- **Estela** (trail) en la blanca con color según efecto: azul retroceso, naranja seguir, morado lateral.

### 14.2 Impacto y bola metida
- **Slow-motion contextual**: si la simulación anticipa (ya la tenemos, es determinista) que una bola va a entrar rozando la boca, ralentizar a 0,3× los últimos 300 ms + zoom de cámara → "¿entra o no entra?".
- **Explosión de partículas 3D** en la tronera con el color de la bola (`InstancedMesh` o `Points`), + destello de luz puntual breve.
- **Números flotantes** de puntuación sobre la tronera (+100, ×2…).
- **Sonido escalonado**: cada bola consecutiva en la racha sube un semitono (escala pentatónica para que siempre suene bien).

### 14.3 Combos y rachas
- **Multiplicador de combo** por bolas seguidas sin fallar, visible y con "termómetro" que se calienta (paño que brilla en los bordes, música que añade capas).
- **Logros de tiro con nombre**: banda + bola, doblete, carambola a dos bandas, tiro largo, corte fino, retroceso a la tronera opuesta, "limpia la mesa". Cada uno con su sello animado.
- **On fire**: tras 3 bolas seguidas, las bolas del jugador dejan estela de fuego y el taco brilla.

### 14.4 Recompensa variable
- **Bola dorada** aleatoria por partida: meterla da monedas extra.
- **Cofres/sobres** al final de partida con rarezas (común → legendaria) y animación de apertura con anticipación (agitado, brillo, reveal).
- **Ruleta diaria** y misiones diarias/semanales ("mete 3 bolas con retroceso").

### 14.5 Progresión
- XP por partida + nivel de jugador con barra que se llena animada al final (con conteo numérico tipo "tick-tick").
- Moneda blanda para skins (además de las de logro), skins de **efectos** (estela, explosión de tronera, confeti de victoria, sonido de bola metida).
- Rango competitivo online con animación de subida/bajada de liga.

### 14.6 Final de partida
- **Replay automático** del mejor tiro de la partida (gratis gracias al determinismo: basta guardar el vector inicial), con cámara cinematográfica y opción de compartir como GIF/vídeo corto.
- Pantalla de resumen con estadísticas que se cuentan una a una, estrellas y récords personales ("¡Nuevo récord de racha!").

### 14.7 Modos arcade (aprovechando reglas como función pura)
- **Contrarreloj**: mete todas en 90 s.
- **Puzzle**: posiciones fijas, "mete la 5 en 1 tiro tocando 2 bandas" con 1–3 estrellas.
- **Power-ups** (modo fiesta): bola imán, tronera gigante, guía extendida, bola explosiva.
- **Desafío diario** con semilla común y ranking.

### 14.8 Guardarraíles
- Ajuste de intensidad de efectos (bajo/medio/alto) y respeto a `prefers-reduced-motion`.
- Presupuesto de partículas según calidad gráfica.
- Nada de mecánicas con dinero real ni cajas de pago (implicaciones legales y éticas; mantener la economía 100 % ganable jugando).

---

## 15. Próximos pasos

1. Prototipo del núcleo (física + reglas + tests golden).
2. Escena Three.js mínima + bucle con paso fijo.
3. `EventBus` y primera capa de juice (hit-stop, partículas, combo).
4. IA en Worker.
5. Repetir este estudio con 3–5 billares web más y completar una matriz comparativa.

---

## Fuentes y licencia

- Repositorio analizado: `F3LIP3X/billar-game-3D` (GitHub), revisado en diciembre de 2026.
- **El repositorio no declara licencia**, lo que por defecto significa "todos los derechos reservados": podemos estudiar las ideas y técnicas (no son propiedad de nadie), pero **no copiar su código, texturas ni assets**. Toda implementación nuestra debe escribirse desde cero.
- Los sonidos que usa provienen de un pack CC0 de terceros (*Pool And Billiards SFX*), que sí podríamos usar directamente desde su fuente original.
- Referencia física general: modelo de rodadura/deslizamiento de esfera maciza (I = 2/5 mR²), rozamiento de Coulomb, colisiones con coeficiente de restitución.
