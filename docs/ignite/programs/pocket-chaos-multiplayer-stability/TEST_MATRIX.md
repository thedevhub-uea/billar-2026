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
- **S**. `pnpm multiplayer:test` ejecuta el consumidor de fichas del SDK y cuatro pruebas principales de Node de perfiles, TLS, acceso, cuotas, restauración, rotación, aislamiento y archivos. Los nueve casos de [turn-sessions.test.ts](../../../../tests/ignite/turn-sessions.test.ts) usan reloj controlado para gracia, caducidad sin derrota, respuestas tardías, error del adaptador, reserva de capacidad, cliente lento, revancha y cien ciclos de sala.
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

Con `pnpm multiplayer:test` pasaron seis casos contando los dos subcasos clásicos. La primera campaña de este corte dio ocho tiros en bola 8 y seis en bola 9. El número varía con la mesa. La partida Chaos de bola 8 en WSS completó doce tiros. Son conexiones TLS de loopback con CA efímera. Los clientes sintéticos confirman el final de la reproducción sin dibujarla.
