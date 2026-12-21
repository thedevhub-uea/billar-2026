# Matriz de validación

- `pnpm test:browser:production` 17/17 en el primer corte B. Playwright Chromium completa dos Chaos en hot-seat de principio a fin, recarga el segundo turno y continúa sin conectividad. Comprueba ausencia de WebSocket y de decisiones CPU, resultados, revancha y salida. Las victorias CPU clásicas incluyen saque, guardado y recarga. Las victorias humanas clásicas desde guardado avanzado son fixtures.
- `vitest run tests/duel-session.test.ts` 5/5. Dos Chaos completos del adaptador con igualdad al final de cada tiro, saque superior a tres segundos, evento simulado de cuatro segundos, comandos inválidos y restauración en el segundo asiento.

## Evidencia por modo

| Función | CPU | Hot-seat | LAN (loopback) | Online (loopback) |
| --- | --- | --- | --- | --- |
| Reglas | C | H, F | L, F | O, F |
| Física | C | H, F | L, D | O, D |
| HUD | C | H | L | O |
| Cámaras | C, P | P | L, P | O, P |
| Audio | P | P | P, D | P, D |
| VFX | P | P | L, P | O, P |
| Puntos | C | H | L, D | O, D |
| Combos | P | P | D, P | D, P |
| Resultados | C | H | L | O |
| Revancha | C | H | L | O |
| Restauración | C | H | L, S | O, S |

- **C**. [game.spec.ts](../../../../tests/browser/game.spec.ts) y table.spec.ts ejercitan las dos mesas, clásico, Chaos, preferencias y recarga.
- **H**. Dos partidas completas hot-seat del mismo archivo. La batería prolongada se ejecuta con `node scripts/pocket-endurance.mjs 900` tras compilar el servidor. Chrome precarga el juego, pasa a offline y recarga antes de jugar. Salta las reproducciones y alterna mesas.
- **F**. [Entradas grabadas](../../../../tests/duel-fixtures.test.ts) en rack cup. Se generaron con el planificador local, se fijaron los comandos y se ejecutaron contra el dominio humano y el adaptador de servidor desde el saque hasta victoria. Se comprueba cada turno y el estado completo. Se prueban reglas clásicas en el adaptador, sin fingir una sesión física de red.
- **D**. [duel-session.test.ts](../../../../tests/duel-session.test.ts) contrasta eventos y resolución oficial de Chaos. La verificación de marcadores y turnos es automática.
- **P**. [presentation](../../../../src/ui/presentation.ts), [vista IGNITE](../../../../src/adapters/ignite/game-view.ts), director y audio compartidos. Evidencia por inspección de la ruta de eventos y pruebas existentes. No se midió la salida acústica ni se verificó manualmente cada cámara, VFX o combo en cada modalidad. Paridad parcial.
- **L, O**. `node scripts/multiplayer-browser.mjs chromium lan nine` y `node scripts/multiplayer-browser.mjs chrome online eight` ejercitan cada entrada de menú con dos procesos de navegador y un servidor independiente. Dos calidades, aislamiento de entradas, apuntado, mesa, partido completo, recuperación, resultados, revancha, abandono y vuelta al menú. Capturas locales en output/playwright/duel-&lt;canal&gt;-&lt;modo&gt;. Las claves se ocultan.
- **S**. `pnpm multiplayer:test` ejecuta el consumidor de fichas del SDK y seis pruebas principales de Node de perfiles, TLS, acceso, cuotas, restauración, rotación, aislamiento y archivos. Los diez casos de [turn-sessions.test.ts](../../../../tests/ignite/turn-sessions.test.ts) usan reloj controlado para gracia, caducidad sin derrota, respuestas tardías, error del adaptador, reserva de capacidad, cliente lento, revancha y cien ciclos de sala.
- Simulación de red y datos en [BENCHMARKS](BENCHMARKS.md). La prueba de aplicación no inyecta pérdida de paquetes TCP.

## Validación física pendiente

En dos equipos autorizados registrar fecha, SHA, navegador, ajustes y tipo de red sin direcciones. Jugar las cuatro combinaciones de reglas y mesa por LAN. Repetir después en redes distintas por la entrada privada autorizada. Comparar marcador, objetivo y turno tras cada tiro, latencia, continuidad en saque largo y resolución de faltas. Desconectar antes del tiro, durante reproducción y tras victoria, probar ambos lados del plazo de gracia y dos votos de revancha. Detener si se pierde autoridad, se aceptan credenciales revocadas o se expone el servicio. Estado LAN física y WAN **NOT_TESTED**.

## Evidencia visual y compatibilidad

[Menú](data/menu.jpg) · [Tiro del rival en cámara orbital](data/shot.jpg) · [Resultados](data/results.jpg). Capturas del juego propio desde Chromium en 1280 × 720. Los nombres son de prueba. Tras la revisión se compactó la fila de acciones y se plegó la dirección del host al conectar.

Las primeras repeticiones de Chromium y Edge agotaron el plazo para entrar en reproducción. Se eliminó el intervalo mínimo rígido entre colocación y tiro y se mantuvo el límite de acciones con presupuesto por sala y asiento. Con esa versión los cinco canales completaron el recorrido ampliado en Online, con rotación de invitación, previsualización, recarga tras tiro, durante reproducción y en resultados. Chromium completó además LAN de bola 9. [Tiempos de control durante pruebas concurrentes](data/loopback.json), sin atribuirlos al rendimiento aislado.

| Canal | Versión local | Escenario |
| --- | --- | --- |
| Chromium | 160.0.8195.19 | LAN y Online |
| Chrome | 159.0.8154.58 | Online |
| Edge | 160.0.4443.27 | Online |
| Firefox | 162.0 | Online |
| Playwright WebKit | 27.2 | Online |

WSS de loopback con nombre de prueba, CA efímera y partida entera de dos clientes Node. Prueba de validación LAN con interfaz sintética sin abrir el listener. Las pruebas gráficas usaron WS de loopback. `pnpm audit` y `pnpm audit --prod` sin avisos conocidos. Gitleaks sin hallazgos en el corte de 21 commits.

### Partidas clásicas a través de WSS · 21 de diciembre

El [cliente de prueba](../../../../tests/duel-planner.ts) usa el planificador para seleccionar entradas de ambos asientos a partir de la mesa recibida. Se compila aparte en .ignite/test-client. La autoridad elige la semilla. Usa los mismos mensajes, permisos, límites y worker que los clientes reales. Se compara cada colocación y tiro del primer cliente (delta) con la instantánea del segundo hasta que el servidor indica un ganador. El límite de 80 tiros aborta el ensayo sin conceder una victoria.

En 7a62d81 con `pnpm multiplayer:test` pasaron seis casos contando los dos subcasos clásicos. La primera campaña de este corte dio ocho tiros en bola 8 y seis en bola 9. El número varía con la mesa. La partida Chaos de bola 8 en WSS completó doce tiros. Son conexiones TLS de loopback con CA efímera. Los clientes sintéticos confirman el final de la reproducción sin dibujarla.

## Verificación de A y procedencia de las capturas

| Conjunto | Resultado observado | Alcance |
| --- | --- | --- |
| `pnpm test:browser`, `pnpm test:browser:production` | 18 + 18 | Chromium. Mesa, juego, offline, reanudación, PWA en producción y aislamiento en desarrollo |
| `pnpm prepare:labs`, `pnpm test:labs` | 63 | Chromium, Firefox y WebKit. Incluye la ciudad con trace |
| `IGNITE_D3D=1` con `pnpm test:labs` | 21 | ANGLE D3D11 en Windows |
| `pnpm test:consumers`, `pnpm starters`, `pnpm test:starters` | 7 + 9 | Consumidores independientes con caché. El ejemplo de sesiones se prueba aparte |
| Nexus en Chrome | [Efectos](data/nexus-effects.json), [matriz](data/nexus-matrix.json), [red](data/nexus-network.json), [visual](data/nexus-visual.json), [ciclo de vida](data/nexus-lifecycle.json) | 100 ciclos del grafo y prueba de recuperación de contexto |
| Repetición posterior a 096db43 | 2 partidas gráficas completas | Online de bola 8 en Chrome 159.0.8154.108 y LAN de bola 9 en Chromium 160.0.8195.19, ambas en loopback |

La primera pasada de desarrollo tras los cambios de A perdió el botón Jugar durante el caso offline de bola 9. Coincidió con la preparación de laboratorios. No se demostró causalidad. Se aislaron los archivos generados y se añadió una comprobación de metadatos privados. Las repeticiones de desarrollo y producción pasaron. Las baterías de laboratorios y navegador preceden a la corrección final de vencimiento. Para esa corrección se repitieron los duelos de dos navegadores y las pruebas específicas de Node y Vitest.

Las imágenes del directorio data proceden del propio juego, generadas con los scripts del repositorio. Sin importación de recursos externos. [Configuración CPU](data/cpu.jpg), [selección de jugadores locales](data/local.jpg), [saque local](data/local-shot.jpg), [LAN](data/lan.jpg), [sala Online](data/online.jpg), [recuperación y cambio de turno](data/restored.jpg), [revancha](data/rematch.jpg) y [cámara de cesta](data/basket.jpg). En la sala la máscara magenta oculta la invitación. La cesta es un ejemplo de la presentación compartida a partir de un fixture de run. Las capturas del modo local proceden de la campaña offline de B.

Para generar clips locales de presentación, compilar con `pnpm build:worker-test` y ejecutar `node scripts/club-evidence.mjs --record`. Los WebM de cesta, cambio de turno, combo, limpieza y victoria quedan en output/playwright/club. Evitar adjuntar grabaciones de una invitación real. La revisión estática comprobó el singular de faltas, los indicadores de turno, la legibilidad y el encuadre. Sigue haciendo falta revisión humana de movimiento, sonido, reflejos y transiciones.

### Recuperación de recursos

En 381cfd7 se añadieron dos pruebas Node y una de Vitest. Las pruebas específicas pasaron. Un worker de prueba lanza un error y el siguiente trabajo usa el reemplazo. Un exceso se rechaza mientras el único worker está ocupado y la parada libera la promesa en curso. El almacenamiento rechaza una clave distinta y elimina registros caducados. El adaptador de prueba interrumpe una escritura y comprueba que la sala entra en mantenimiento sin difundir el nuevo número de revisión ni asignar una derrota. La prueba [de versión futura](../../../../tests/adapters/online.test.ts) cubre el lector de checkpoints compartido. Se simuló la falta de escritura sin agotar el disco físico.
