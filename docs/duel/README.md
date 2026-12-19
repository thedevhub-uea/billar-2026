# Pocket Chaos · Juego público y verificación

Revisión de implementación del 18 y 19 de diciembre de 2026. Base y riesgos en la [auditoría inicial](../duel-audit.md). La [sesión bilingüe](../../tareas/sesion-reglas-y-duelo-cpu.md) conserva el encargo original. **Implementado con limitaciones.** Los jefes y el equilibrio final están pendientes.

## Cómo jugar / How to play

Abre la raíz del sitio. Confirma la calidad. Elige Duelo contra CPU, modalidad, mesa y dificultad, o inicia una run. La semilla es opcional. Coloca la blanca en la zona marcada o usa Posición automática. Toca el paño para apuntar. Con el foco en la mesa usa las flechas, Espacio para disparar, V para cambiar la cámara y Esc para la pausa. Puedes saltar la reproducción. En Pausa puedes guardar y salir. Vuelve por Continuar partida. Para cambiar el perfil usa Ajustes en el menú. Mesa libre conserva los escenarios y comodines de IGNITE.

Open the site root, confirm quality and choose CPU duel or New run. Select a style, rack and opponent. Place the cue ball in the highlighted area or choose Auto place. Click or tap to aim. With focus on the table use arrows to adjust angle and power, Space to shoot, V for the camera and Esc to pause. Save and exit, then Continue game. Settings changes the profile. Free play retains the IGNITE sandbox.

[Selector inicial](gate.png) · [Zona de saque en la vista cenital](break.png). Capturas propias de Playwright en esta rama, sin recursos gráficos externos nuevos.

## Cobertura de la sesión

| Requisito | Estado | Evidencia verificable |
|---|---|---|
| Fase 0 | Medido, políticas provisionales | [Matriz y 320 simulaciones](../duel-audit.md), [D-18 a D-20](../06-decisiones.md) |
| A1 | Implementado | [Geometría y semilla](../../tests/rules/variants.test.ts), [rack](../../src/adapters/ignite/rack.ts) |
| A2 | Implementado | [Bola 8](../../tests/rules/eight-ball.test.ts), [saque y 8 ilegal](../../tests/rules/variants.test.ts) |
| A3 | Implementado | [Menor viva y combinaciones](../../src/rules/nine-ball.ts), [casos límite](../../tests/rules/variants.test.ts) |
| A4 | Verificado en la muestra | [Puertos reales](../../src/app.ts), [presupuesto, cancelación y errores](../../tests/ai/cpu.test.ts), [latido del Worker](../../tests/browser/worker.spec.ts), [liga](league.csv) |
| A5 | Implementado | [Menú ES/EN](../../src/ui/lobby.ts), [colocación, ayuda, pausa y resultados](../../src/ui/match-view.ts), [cámaras](../../tests/browser/table.spec.ts) |
| A6 | Verificado en Chromium | [Clásico de 8 y 9 desde el saque, victorias CPU, finales humanos desde guardado, niveles, revancha, abandono, recarga](../../tests/browser/game.spec.ts) |
| B1 | Implementado | [Fórmulas](../../tests/scoring/scoring.test.ts), [marcadores y desglose](../../src/ui/scoreboard.ts) |
| B2 | Implementado para rondas ordinarias | [Tabla, interés y avance](../../tests/run/progression.test.ts), [recarga IGNITE](../../tests/run/game.test.ts), [progresión](../../src/run/index.ts). Jefes fuera de sesión |
| B3 | Implementado, cierre provisional | [Marcadores y restauración en ambas mesas](../../tests/browser/game.spec.ts), [empate y rachas](../../tests/run/game.test.ts) |
| B4 | Medido con límites | [Simulador](../../scripts/run-balance.mjs). No se acredita el equilibrio de los últimos actos |
| G1 | Verificado en un equipo | [Selector y mesa libre](../../tests/browser/table.spec.ts), [sin WebGL](../../tests/browser/flat.spec.ts), [perfiles](../../scripts/duel-graphics.mjs) |
| Guardado | Implementado | [Migraciones](../../tests/storage/save-manager.test.ts), [sync](../../tests/storage/sync-service.test.ts), [cuarentena y aviso](../../tests/browser/flat.spec.ts) |
| Calidad | Comprobada localmente | Comandos y límites más abajo. El PR y sus checks son la referencia para CI y revisiones |

## Arquitectura y compatibilidad

[main.ts](../../src/main.ts) muestra HTML y CSS, lee la preferencia con recuperación a Bajo y espera la confirmación. [La composición](../../src/app.ts) crea el motor tras la elección. La vista se importa al empezar a jugar. Se mantiene una escena por documento. El sandbox también espera la elección y puede reducir calidad al recuperar el contexto o detectar rasterización por software. El juego aplica los cuatro presets reales a la vista. Usa Texture Only, sin fibras experimentales. El tamaño del búfer de imagen y el coste de sombras cambian con el perfil. Si WebGL falla, [la proyección en canvas](../../src/adapters/ignite/flat-table.ts) reproduce el mismo World.

[GameEngine](../../src/engine/game-engine.ts) conserva la única máquina de fases. El solver del jugador, el simulador de candidatos y el reproductor usan IGNITE, con física a 480 Hz y eventos a 120 Hz. El Worker de simulación y el Worker de decisiones son independientes. No cambia el SDK. El bus alimenta los efectos de embocadura, faltas, combos y Chaos Clear, y las señales sonoras de turno y resultado. La cámara lenta en combinaciones se limita a una ventana de 1,2 s y respeta la preferencia de movimiento reducido. La interfaz permite silenciar el sonido. Los diagnósticos de CPU y primer fotograma se registran localmente con Performance API.

Se amplían [puertos TypeScript locales](../../src/engine/ports.ts) con variante opcional para consumidores antiguos. El arranque del duelo acepta nivel, semilla, variante y estilo. El identificador de variante prevalece durante toda la partida. No cambian shared 0.1.0, IGNITE 0.2.0 ni el formato de SaveEnvelope. El [esquema local 3](../../src/storage/save-schema.ts) guarda variante, estilo, tiro de saque, grupos, turno, fase estable, bola en mano, semilla, mesa, nivel, último tiro, estadísticas, desgloses, economía y rachas. El objetivo legal se deriva de las bolas vivas y las reglas guardadas. Se restaura bajo demanda. La pausa cancela la decisión. Una respuesta de otra sesión no puede disparar.

La [migración](../../src/storage/migrations.ts) conserva 1→2. Para 2→3 exige el conjunto histórico completo de identificadores, incluidas las bolas retiradas. Los datos antiguos no distinguen estadísticas por lado. Empiezan en cero y el jugador recibe un aviso. Se conserva el objetivo de la ronda en curso, aunque procediera del prototipo. Las rondas siguientes usan la tabla vigente. Una versión futura, mesa ambigua o estado incoherente usa la recuperación de SaveManager con cuarentena y copia previa si están disponibles. Si el almacenamiento está bloqueado se avisa y se usa memoria temporal. Al recargar durante el tiro se restaura la última fase estable. Volver a un cliente de esquema 2 exige recuperar una copia anterior.

## Reglas y propuestas pendientes

En clásico, embocar legalmente conserva el turno. Una falta da bola en mano. La zona de saque termina en x = −0,635 m. Blanca embocada, salida sin evento de tronera, ausencia de contacto y primer contacto ilegal son faltas. Si no entra una bola objeto, debe haber una banda posterior al primer contacto. D-13 incluye todos los contactos en el tick mínimo. En bola 8 el primer grupo embocado legalmente se asigna por orden físico, incluso en saque. La 8 se juega cuando el grupo ya estaba vacío antes del tiro. La función pura conserva D-15 por defecto. El puerto público y la CPU eligen provisionalmente derrota en saque para evitar una decisión sin salida. En bola 9 se puede combinar tras tocar la menor viva. La 9 legal gana incluso en el saque. Si sale o entra con falta gana el contrario.

Estas son reglas de producto. Las [reglas de la WPA, apartados 4, 4.3 y 5.6](https://wpapool.com/wp-content/uploads/2025/10/2025.09.15-WPA-Rules-NP.pdf) contemplan cantar tiros en bola 8, mesa abierta tras el saque, opciones de reposición o repetición para la 8 de saque y reposición de la 9 con falta. El juego prescinde de esas opciones y del requisito competitivo de cuatro bolas a banda en el saque seco.

En [Chaos](../../src/engine/match.ts) se alternan seis tiros por persona sin turno extra. La 8 y la 9 puntúan como objetos. En el triángulo se permite empezar por cualquiera, en el rombo se exige la menor. No hay falta por ausencia de banda. Cada persona mantiene su racha, marcador y desglose. Se recarga una mesa vacía. Decide el total tras doce tiros, con empate explícito. Esta propuesta prioriza el mismo número de oportunidades sobre el cierre anticipado.

[Puntos](../../src/scoring/score-shot.ts) por objeto = (100 + 25 × bandas, hasta cuatro) × (1 + 0,2 × continuaciones). Solo cuentan las bandas anteriores a la primera embocadura. Orden por tick y después número. Un fallo sin falta conserva la racha. Una falta reinicia y suprime los puntos sin borrar los hechos. Se suma y multiplica por el número de objetos embocados y por tres si entran todos los restantes y eran al menos tres. Se redondea una vez. Los multiplicadores de habilidades siguen vacíos. Chaos Clear gana inmediatamente una ronda del Run.

Run alterna actos de cinco rondas con ocho tiros en triángulo y seis en rombo. Se abonan tres monedas, los tiros sobrantes y una por cada cinco ahorradas antes de cobrar, hasta cinco de interés. No se repite el pago al restaurar la fase de recompensa. Los puestos 5, 10, 15 y 20 se reservan para jefes. Se puede guardar antes de ellos o practicar desde la siguiente ronda ordinaria, sin victoria ni recompensa del jefe. No hay victoria de campaña en R20. La tienda, las habilidades, las fichas y la [propuesta alternativa](../08-modo-roguelike.md) quedan fuera. Los comodines siguen en Mesa libre.

## CPU y medidas

El [planificador](../../src/ai/planner.ts) valida posiciones, filtra trayectorias por obstáculos, ordena líneas directas, cortes y alternativas de banda, varía potencia y giro y añade error con semilla antes de simular. Compara los resultados con las mismas reglas. Difícil valora también la posición que quedará al siguiente tirador. Se limita la búsqueda a 3, 9 o 18 candidatos y 1.650 ms. El [cliente](../../src/ai/worker-client.ts) termina el Worker al resolver, cancelar o fallar. El límite ordinario es 1.900 ms. Conserva el mejor tiro evaluado, o uno ejecutable sin afirmar legalidad si no hay simulación. Si falta incluso este último se ofrece reintento. Los temporizadores no garantizan tiempo real en pestañas suspendidas.

`node scripts/duel-league.mjs 4` ejecutó 48 partidas en tres páginas de Chromium 160 con cuatro semillas por mesa, ambos órdenes de saque y las tres parejas de niveles. [CSV por partida](league.csv). El comando genera league.log local con cada tiro. En 498 decisiones hubo cero timeouts, errores y respaldos sin simular. Las 48 terminaron por tiro ganador, sin empate ni truncamiento. Media de 11,17 tiros en bola 8 y 9,58 en bola 9.

| Nivel | Victorias / derrotas | Tiros | Faltas | Simulaciones medias | p50 / p95 / p99 / máx. en ms |
|---|---|---:|---:|---:|---|
| Fácil | 1 / 31 | 100 | 5 | 2,87 | 145,1 / 253,1 / 273,5 / 277,3 |
| Normal | 17 / 15 | 188 | 5 | 7,39 | 227,6 / 403,3 / 488,7 / 493,7 |
| Difícil | 30 / 2 | 210 | 2 | 13,73 | 290,1 / 645 / 852,5 / 907 |

Difícil ganó 8/8 contra Fácil en cada mesa y 7/8 contra Normal en cada mesa. El signo de la diferencia favorece a Difícil en los ocho pares de semilla y variante frente a Fácil. Una prueba de signos bilateral sobre pares independientes daría 2/256 ≈ 0,0078. La selección fija de semillas y las aperturas repetidas limitan la generalización.

### Equilibrio

`node scripts/run-balance.mjs` usa IGNITE y las reglas del Run, ocho semillas por dificultad y mesa, sin habilidades. Evalúa el mismo presupuesto completo de tiros frente a cada objetivo de su mesa. El tope de candidatos se conserva sin corte por reloj. Las cifras son rondas que alcanzan el objetivo de ocho intentos. No son tasas de jugadores humanos.

| Mesa | Nivel | Rondas ordinarias del primer acto de esa mesa | Máximo |
|---|---|---|---:|
| Triángulo | Fácil | R1–4 · 8, 8, 6, 5 | 1.775 |
| Triángulo | Normal | R1–4 · 8, 8, 8, 8 | 3.265 |
| Triángulo | Difícil | R1–4 · 8, 8, 8, 8 | 3.500 |
| Rombo | Fácil | R6–9 · 0, 0, 0, 0 | 900 |
| Rombo | Normal | R6–9 · 5, 1, 1, 0 | 2.745 |
| Rombo | Difícil | R6–9 · 6, 2, 0, 0 | 2.300 |

Ninguna muestra alcanzó R9 ni los objetivos ordinarios de los actos 3 y 4. No hubo Chaos Clear. Las primeras rondas resultan fáciles para el planificador y las últimas necesitan playtests con habilidades antes de aprobar el equilibrio. No se alteró ningún objetivo.

### Gráficos

`pnpm build:worker-test`, `node scripts/duel-graphics.mjs` y `node scripts/duel-graphics.mjs 4`. Windows, i7-10700K, RTX 3060 Ti, D3D11, Chromium 160.0.8195.19, 960 × 540, una carga por perfil y 60 intervalos rAF en la mesa quieta. Selector desde navegación y primer frame desde Jugar, en ms. Heap JS en MB, sin memoria GPU.

| Perfil | Selector | Primer frame | FPS | p95 / p99 ms | Heap | Ancho interno |
|---|---:|---:|---:|---|---:|---:|
| Bajo | 97,6 | 2.720,9 | 144,0 | 7,1 / 7,1 | 111,6 | 672 |
| Medio | 61,8 | 1.138,4 | 144,0 | 7,0 / 7,1 | 110,2 | 960 |
| Alto | 70,9 | 1.291,1 | 144,0 | 7,0 / 7,1 | 111,8 | 960 |
| Ultra | 55,0 | 1.097,0 | 144,0 | 7,0 / 7,1 | 97,2 | 1.296 |
| Bajo, CPU limitada 4× | 857,7 | 7.177 | 106,7 | 20,8 / 20,8 | 84,0 | 672 |

Bajo arrancó primero, con cachés menos calientes. Las tasas se acercan al refresco de pantalla. La limitación de CPU por CDP conserva la GPU dedicada. Falta un equipo modesto físico, una muestra larga con movimiento y una comparación gráfica A/B con el sandbox de la base.

## Verificación y límites

- Windows, Node 24.14.0, pnpm 10.0.0 mediante Corepack y lockfile congelado. El pnpm global 11 rechazaba los scripts anidados. Se usó un lanzador local. El manifiesto de dependencias de OneDrive no se podía leer. Se conservó la carpeta original y se reinstalaron las dependencias con enlace hoisted.
- `pnpm check` y `pnpm coverage` pasaron con 224 pruebas en 39 archivos. La cobertura de Vitest no incluye los recorridos Playwright. `pnpm format:check` pasó. `pnpm build --outDir .ignite/duel-dist` produjo el build PWA sin modificar la distribución histórica versionada.
- `pnpm test:browser` y `pnpm test:browser:production` pasaron 14 casos cada uno. Repetidos tras corregir el doble cierre de audio con `--output output/playwright/final-dev` y `--output output/playwright/final-prod`. Los escenarios completos usan Chromium, Worker real, WebGL y la interfaz desde el saque. Los casos de victoria humana y recompensa restauran posiciones preparadas. Un caso separado deshabilita WebGL. No se certifican otras GPU o navegadores.
- Durante la integración se corrigieron el lanzador de Playwright por grupo, la configuración PWA del harness, un import de tipos de ESLint y una banda de más en la puntuación. El test nuevo falló con 125 y pasó con 100. No se relajaron umbrales.
- Smoke local con axe-core 4.11.1 en selector, menú, configuración, colocación y tiro, y pa11y 9.1.1 en la entrada, sin infracciones reportadas. No equivale a una auditoría con lector de pantalla. La interfaz pública es ES/EN. El sandbox histórico conserva sus herramientas y textos originales.
- `python3 -B -m unittest discover -s scripts` pasó 7 pruebas. Desde backend con DJANGO_DEBUG=true, `python manage.py makemigrations --check --dry-run` sin cambios y `python manage.py test` con 16 pruebas correctas. Sin prueba de sincronización contra un servidor externo.
- Docker local estaba detenido. Se usó Gitleaks 8.30.1 oficial con checksum verificado y `gitleaks git --redact --no-banner .`. El flujo de CI repite el análisis. No hay despliegue ni fusión automática.

## English review notes

The public composition uses IGNITE and the real CPU for both rack variants. Local schema 3 migrates complete historical ID sets and retains the current round. Future or ambiguous saves go through the backup and quarantine mechanism. The browser suite covers both classic games from the break and prepared human finishes, both alternating score duels, Run reward and restore, the graphics gate, mobile storage denial, free play, Worker and WebGL loss fallback. See [policy proposals](../06-decisiones.en.md). Boss gates, late-act balance and physical low-end GPU verification remain open. No external assets, SDK changes or merge.
