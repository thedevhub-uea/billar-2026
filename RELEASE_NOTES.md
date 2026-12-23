# Pocket Chaos · Notas de versión / Release notes

## Unreleased

### Added / Añadido

- [2026-12-22-club-player-accounts](docs/changes/2026-12-22-club-player-accounts.md) — Entrar con una cuenta de jugador del club y publicar desde el código fuente en The Dev Hub Cloud / Sign in with a club player account and publish from source on The Dev Hub Cloud

- [2026-12-21-release-branch](docs/changes/2026-12-21-release-branch.md) — Guardar cada entrega verificada en una rama propia que sincroniza el panel del club / Store each verified release on its own branch for the club panel to synchronize

- [2026-12-21-platform-service](docs/changes/2026-12-21-platform-service.md) — Publicar juego y servicio online en un único contenedor de The Dev Hub, con copias y recuperación / Publish the game and online service in one The Dev Hub container, with backups and recovery

- [2026-12-21-club-publication](docs/changes/2026-12-21-club-publication.md) — Separar los artefactos y verificar dos navegadores bajo HTTPS / Split release artifacts and verify two browsers over HTTPS

- [2026-12-21-club-accounts](docs/changes/2026-12-21-club-accounts.md) — Añadir identidades temporales, salas y resultados transaccionales / Add temporary identities, rooms and transactional results

- [2026-12-21-club-authority](docs/changes/2026-12-21-club-authority.md) — Vincular las plazas de IGNITE a una identidad opcional y separar el transporte / Bind IGNITE seats to optional principals and decouple transport

- [2026-12-21-ignite-session-recovery](docs/changes/2026-12-21-ignite-session-recovery.md) — Prueba la recuperación del worker y el cierre seguro cuando falla el almacenamiento. / Test worker recovery and safe shutdown when storage fails.

- [2026-12-21-pocket-classic-wss](docs/changes/2026-12-21-pocket-classic-wss.md) — Comprueba partidas clásicas completas con dos clientes WSS y dos formatos de réplica. / Verify complete classic matches using two WSS clients and both replica formats.

- [2026-12-20-pocket-private-qa](docs/changes/2026-12-20-pocket-private-qa.md) — Los controles de Pocket Chaos comprueban WSS, reconexión y partidas completas en dos navegadores. / Pocket Chaos checks cover WSS, reconnection and complete games across two browsers.

- [2026-12-20-pocket-private-duels](docs/changes/2026-12-20-pocket-private-duels.md) — El menú abre duelos LAN y online en la mesa 3D con invitación y revancha. / The menu opens LAN and online duels on the 3D table with invitations and rematches.

- [2026-12-20-ignite-private-sessions](docs/changes/2026-12-20-ignite-private-sessions.md) — IGNITE incorpora salas privadas por turnos con TLS, recuperación y almacenamiento opcional. / IGNITE adds private turn-based rooms with TLS, recovery and optional storage.

- [2026-12-20-pocket-sessions](docs/changes/2026-12-20-pocket-sessions.md) — Pocket Chaos añade duelos locales con dos personas, guardado independiente y resultados compartidos. / Pocket Chaos adds two-person local duels, separate saves and shared results.

- [2026-12-20-ignite-gpu-probes](docs/changes/2026-12-20-ignite-gpu-probes.md) — El SDK permite consultar oclusión de forma asíncrona y cargar atlas BC1 con alternativa RGBA8. / The SDK adds asynchronous visibility queries and BC1 atlas uploads with an RGBA8 fallback.

- [2026-12-19-ignite-render-graph](docs/changes/2026-12-19-ignite-render-graph.md) — IGNITE incorpora un grafo WebGL opcional con HDR, sondas, reflejos, AO y perfiles de calidad. / IGNITE adds an optional WebGL graph with HDR, probes, reflections, AO and quality presets.
- [2026-12-19-ignite-authority](docs/changes/2026-12-19-ignite-authority.md) — Un servidor local de IGNITE valida comandos, replica salas y permite predecir y reconciliar movimiento. / A local IGNITE server validates commands, replicates rooms and supports motion prediction and reconciliation.
- [2026-12-19-ignite-online-duel](docs/changes/2026-12-19-ignite-online-duel.md) — El laboratorio de Pocket Chaos permite jugar un duelo local en red con puntuación y física en el servidor. / The Pocket Chaos lab supports a local network duel with server-side scoring and physics.
- [2026-12-20-ignite-nexus](docs/changes/2026-12-20-ignite-nexus.md) — Nexus reúne las tres rutas en Aster y añade nueve ejemplos independientes y una guía de medición bilingüe. / Nexus integrates all three paths in Aster with nine independent examples and a bilingual measurement guide.

- [2026-12-19-club-presentation](docs/changes/2026-12-19-club-presentation.md) — El HUD bilingüe muestra objetivos, turnos y puntos y coordina las cámaras, las cestas y la música. / The bilingual HUD shows targets, turns and points and coordinates cameras, baskets and music.
- [2026-12-19-ignite-presentation](docs/changes/2026-12-19-ignite-presentation.md) — IGNITE incorpora secuencias cancelables, presupuestos de efectos y mezcla programable. / IGNITE adds cancellable sequences, effects budgets and scheduled audio mixing.

- [2026-12-18-duel-rules](docs/changes/2026-12-18-duel-rules.md) — Se conectan bola 8 y bola 9 a las reglas, el guardado y la CPU real de IGNITE. / Connect eight-ball and nine-ball to rules, saves and the IGNITE CPU.
- [2026-12-19-public-table](docs/changes/2026-12-19-public-table.md) — El menú bilingüe permite escoger calidad antes de jugar, apuntar, pausar y reanudar. / Choose quality before play, aim, pause and resume from a bilingual menu.
- [2026-12-19-chaos-rounds](docs/changes/2026-12-19-chaos-rounds.md) — Run y Duelo Chaos suman puntos, muestran rachas y guardan el progreso. / Run and Chaos Duel score shots, display streaks and save progress.

- [2026-12-17-ignite-visual-parity](docs/changes/2026-12-17-ignite-visual-parity.md) — Se verifica el movimiento intermedio de las bolas con cinco configuraciones visuales. / Check intermediate ball motion under five visual configurations.

- [2026-12-17-ignite-stage-probes](docs/changes/2026-12-17-ignite-stage-probes.md) — Se prueban la recuperación de los cinco perfiles y la generación de terrenos en Worker. / Exercise recovery at five quality levels and compare terrain generation in a Worker.

- [2026-12-17-vista-cenital-2d](docs/changes/2026-12-17-vista-cenital-2d.md) — Se puede jugar en vista cenital 2D, la vista de inicio en móviles y tabletas (en ordenador se empieza en 3D y se cambia con 6 o V): toda la mesa desde arriba, se apunta con el ratón o tocando y se tira manteniendo y soltando. / The game can be played in a 2D top-down view, the starting view on phones and tablets (computers start in 3D and switch with 6 or V): the whole table from above, aim with the mouse or by touch and shoot by holding and releasing.
- [2026-12-16-ignite-sdk](docs/changes/2026-12-16-ignite-sdk.md) — IGNITE incorpora un SDK 3D local con física opcional, escenas y recursos reutilizables. Pocket Chaos conserva su simulación de billar. / IGNITE gains a local 3D SDK with optional physics, reusable scenes and resources. Pocket Chaos keeps its billiard simulation.
- [2026-12-16-ignite-labs](docs/changes/2026-12-16-ignite-labs.md) — Ocho demos y seis plantillas permiten probar el SDK con plataformas, vehículos, agua y una ciudad por sectores. / Eight demos and six templates exercise the SDK with platforms, vehicles, water and a sector-based city.
- [2026-12-16-rules-scoring-cpu](docs/changes/2026-12-16-rules-scoring-cpu.md) — Se añaden reglas locales de bola 8, puntuación de Run y CPU basada en IGNITE con Worker; la integración de duelo espera la variante/rack de A1. / Add local 8-ball rules, Run scoring and an IGNITE-backed CPU Worker; duel integration awaits A1's table variant and rack.
- [2026-12-16-jokers](docs/changes/2026-12-16-jokers.md) — Los diez comodines definidos se pueden probar en rondas del sandbox, con tres categorías y precios. / The ten defined jokers can be tried in sandbox rounds, with three tiers and prices.
- [2026-12-15-reality](docs/changes/2026-12-15-reality.md) — El juego y el sandbox comparten la física y los gráficos 3D de Billiards Reality. / The game and sandbox share Billiards Reality physics and 3D graphics.
- [2026-12-16-sandbox-feedback](docs/changes/2026-12-16-sandbox-feedback.md) — En el sandbox, meter bolas, rozar la tronera, hacer combos y vaciar la mesa tienen sonido, destellos, textos flotantes y confeti. / In the sandbox, potting balls, touching the pocket lip, combos and clearing the table have sound, flashes, floating labels and confetti.
- [2026-12-16-game-feedback](docs/changes/2026-12-16-game-feedback.md) — En el juego, meter bolas, rozar la tronera, las faltas, los combos, vaciar la mesa y Chaos Clear tienen sonido, destellos, puntos flotantes y confeti. / In the game, potting balls, touching the pocket lip, fouls, combos, clearing the table and Chaos Clear have sound, flashes, floating points and confetti.

### Changed / Modificado

- [2026-12-21-club-lobby](docs/changes/2026-12-21-club-lobby.md) — Unificar el menú y descubrir online desde la subruta del juego / Unify the menu and discover online play under the game path

- [2026-12-17-ignite-isolated-projects](docs/changes/2026-12-17-ignite-isolated-projects.md) — Se miden los seis proyectos aislados y una escena de control sin física. / Measure six isolated projects and a rendering control without physics.

- [2026-12-17-ignite-sdk-stability](docs/changes/2026-12-17-ignite-sdk-stability.md) — Se integra la optimización en el SDK y se acotan la precarga y la recuperación tras fallos. / Integrate optimizations into the SDK branch and bound prefetch and fault recovery.

- [2026-12-17-ignite-shot-effects](docs/changes/2026-12-17-ignite-shot-effects.md) — Se miden tiros hasta el primer fotograma y se conectan ráfagas visuales a la reproducción. / Measure shots through the first frame and connect visual bursts to playback.

- [2026-12-17-ignite-reconcile](docs/changes/2026-12-17-ignite-reconcile.md) — Se reconcilia el Worker de tiros con las reglas, la CPU y la cámara cenital. / Reconcile the shot Worker with rules, CPU and the overhead camera.

- [2026-12-16-engine](docs/changes/2026-12-16-engine.md) — Optimización del motor 3D y mediciones reproducibles en GPU integrada. / 3D engine optimization and reproducible integrated GPU measurements.
- [2026-12-16-dist-sandbox-oficial](docs/changes/2026-12-16-dist-sandbox-oficial.md) — La distribución compilada abre directamente la mesa de Pocket Chaos con los comodines y los efectos, y el panel de desarrollo queda en debug.html. / The compiled distribution opens the Pocket Chaos table directly with the jokers and effects, and the development panel stays in debug.html.
- [2026-12-16-sandbox-oficial](docs/changes/2026-12-16-sandbox-oficial.md) — Al abrir la URL se entra directamente en la mesa de IGNITE, que ahora se llama Pocket Chaos, y el panel de desarrollo pasa a debug.html. / Opening the URL goes straight into the IGNITE table, now named Pocket Chaos, and the development panel moves to debug.html.
- [2026-12-16-ignite-saneamiento](docs/changes/2026-12-16-ignite-saneamiento.md) — El motor de Billiards Reality pasa a llamarse IGNITE, queda autocontenido en src/ignite y se conecta al juego solo desde src/adapters/ignite. / The Billiards Reality engine is renamed IGNITE, kept self-contained in src/ignite and connected to the game only from src/adapters/ignite.
- [2026-12-16-dist-jokers](docs/changes/2026-12-16-dist-jokers.md) — La distribución compilada incluye los comodines, los efectos del sandbox y el motor IGNITE. / The compiled distribution includes the jokers, the sandbox effects and the IGNITE engine.
- [2026-12-15-compiled-dist](docs/changes/2026-12-15-compiled-dist.md) — La distribución incluye el juego y el sandbox listos para servir por HTTP. / The distribution includes the game and sandbox ready to serve over HTTP.

### Fixed / Corregido

- [2026-12-23-visual-regressions-and-progress](docs/changes/2026-12-23-visual-regressions-and-progress.md) — Recuperar la composición de la portada dentro de The Dev Hub Cloud y conservar el progreso en la cuenta del jugador / Restore the layout of the menu inside The Dev Hub Cloud and keep progress in the player's account

- [2026-12-21-ball-on-the-wood](docs/changes/2026-12-21-ball-on-the-wood.md) — Una bola que se para sobre la madera de la banda termina el tiro y cuenta como fuera de la mesa / A ball that stops on the cushion wood ends the shot and counts as off the table

- [2026-12-21-sandboxed-pages](docs/changes/2026-12-21-sandboxed-pages.md) — Jugar dentro del sandbox de The Dev Hub en Chromium, Firefox y WebKit / Play inside The Dev Hub sandbox in Chromium, Firefox and WebKit

- [2026-12-21-session-continuity](docs/changes/2026-12-21-session-continuity.md) — Conservar la plaza si se pierde una respuesta y limitar turnos, salas y sesiones inactivas / Keep the seat when a reply is lost and limit idle turns, rooms and sessions

- [2026-12-21-club-acceptance](docs/changes/2026-12-21-club-acceptance.md) — Refuerza la inspección de archivos y prueba cuatro recorridos HTTPS completos. / Tighten package inspection and test four complete HTTPS flows.

- [2026-12-21-optional-seat](docs/changes/2026-12-21-optional-seat.md) — Conserva el formato de plazas de los adaptadores sin proveedor de identidad. / Preserve the seat format for adapters without an identity provider.

- [2026-12-21-club-browser-policy](docs/changes/2026-12-21-club-browser-policy.md) — Comprobar CSP durante la partida y aislar las capturas de WebKit / Check CSP during play and isolate WebKit capture behavior

- [2026-12-21-club-dense-break](docs/changes/2026-12-21-club-dense-break.md) — Acotar los impactos de presentación en saques densos / Bound replicated impacts in dense breaks

- [2026-12-20-ignite-session-expiry](docs/changes/2026-12-20-ignite-session-expiry.md) — Separa la caducidad de sala de la derrota por abandono y protege el turno activo. / Separate room expiry from forfeits and protect the active turn.

- [2026-12-20-ignite-native-config](docs/changes/2026-12-20-ignite-native-config.md) — Resuelve el módulo de configuración local con su extensión explícita. / Resolve the local configuration module with its explicit extension.

- [2026-12-17-ignite-stage-lifetime](docs/changes/2026-12-17-ignite-stage-lifetime.md) — Se estabiliza el tamaño intrínseco del lienzo y se liberan los controles de laboratorio. / Stabilize intrinsic canvas sizing and detach lab controls.

- [2026-12-17-ignite-rider-transport](docs/changes/2026-12-17-ignite-rider-transport.md) — Se corrige el arrastre en plataformas giratorias y la detección de suelo al reaparecer. / Correct rotating platform transport and ground detection on respawn.

- [2026-12-15-production-base](docs/changes/2026-12-15-production-base.md) — El juego, el sandbox y la PWA funcionan en subdirectorios. / The game, sandbox and PWA work in subdirectories.

### Removed / Eliminado

- [2026-12-16-remove-unused-engines](docs/changes/2026-12-16-remove-unused-engines.md) — Se retiran el motor de física propio, el render 2D, las cámaras, el input y la demo de gráficos, que el juego no usaba. / The own physics engine, the 2D render, cameras, input and graphics demo that the game did not use are removed.
- [2026-12-16-ignite-dead-code](docs/changes/2026-12-16-ignite-dead-code.md) — Se elimina código sin uso en IGNITE y en el motor del juego. / Unused code is removed from IGNITE and the game engine.
### Security / Seguridad

- [2026-12-21-club-artifact-safety](docs/changes/2026-12-21-club-artifact-safety.md) — Distribuir los avisos de licencia y aclarar la plantilla de secretos / Ship license notices and clarify the secret template

- [2026-12-21-club-recovery](docs/changes/2026-12-21-club-recovery.md) — Exigir migración y validar la clave de la instalación antes de aceptar partidas / Require migration and verify the installation key before accepting games

- [2026-12-20-ignite-private-output](docs/changes/2026-12-20-ignite-private-output.md) — Aísla los resultados privados del servidor de desarrollo y corrige el singular en el HUD. / Keep private outputs off development servers and fix singular HUD labels.

- [2026-12-17-ignite-model-limits](docs/changes/2026-12-17-ignite-model-limits.md) — Valida los contenedores GLB locales antes de decodificar. / Validate local GLB containers before decoding.

- [2026-12-17-ignite-build-glob](docs/changes/2026-12-17-ignite-build-glob.md) — Se actualiza glob en la compilación PWA. / Update glob in the PWA build.

### Performance / Rendimiento

- [2026-12-21-club-replication](docs/changes/2026-12-21-club-replication.md) — Omitir campos de juego idénticos entre revisiones del protocolo online / Omit unchanged game fields between online protocol revisions

- [2026-12-20-ignite-frame-validation](docs/changes/2026-12-20-ignite-frame-validation.md) — Estabiliza los shaders, los efectos y la carga del profiler urbano. / Stabilize shaders, effects and city profiler loading.

- [2026-12-20-ignite-turn-deltas](docs/changes/2026-12-20-ignite-turn-deltas.md) — Reduce la replicación de partidas y separa las mediciones del anfitrión. / Reduce match replication and isolate host measurements.

- [2026-12-20-ignite-frame-budgets](docs/changes/2026-12-20-ignite-frame-budgets.md) — Acota la precarga urbana, reutiliza objetivos y mide los pasos de la ciudad. / Bound city preloading, reuse targets and measure city steps.

- [2026-12-19-ignite-performance](docs/changes/2026-12-19-ignite-performance.md) — IGNITE mide los costes por fase, crea instancias directamente y prepara sectores visuales en Workers. / IGNITE profiles runtime phases, builds instances directly and prepares visual cells in workers.

- [2026-12-17-ignite-demo-costs](docs/changes/2026-12-17-ignite-demo-costs.md) — Se separan los intervalos de presentación, el envío CPU y las consultas GPU en las demos. / Separate presentation intervals, CPU submission and GPU queries for built demos.

- [2026-12-17-pocket-families](docs/changes/2026-12-17-pocket-families.md) — Se amplía el ensayo de saturación de cinco familias visuales. / Extend the saturation experiment to five effect families.

- [2026-12-17-ignite-fiber-priority](docs/changes/2026-12-17-ignite-fiber-priority.md) — Se priorizan contactos y se estabilizan el detalle textil y la resolución adaptativa. / Prioritize contacts and stabilize cloth detail and adaptive resolution.

### Documentation / Documentación

- [2026-12-21-readiness-evidence](docs/changes/2026-12-21-readiness-evidence.md) — Guía de publicación en The Dev Hub, auditoría, matriz de 72 criterios y evidencia del candidato / The Dev Hub publication guide, audit, 72-criteria matrix and candidate evidence

- [2026-12-21-pocket-program-report](docs/changes/2026-12-21-pocket-program-report.md) — Documenta los cuatro modos, las campañas de estabilidad y los límites de la prueba privada. / Document all four modes, endurance campaigns and private test limitations.

- [2026-12-18-ignite-consolidation](docs/changes/2026-12-18-ignite-consolidation.md) — Se unifican la revisión de IGNITE y las optimizaciones de Pocket Chaos, con trazabilidad de autorías y una guía separada para M1. / Consolidate IGNITE and Pocket Chaos into one review with an authorship map and a separate M1 guide.

- [2026-12-18-ignite-city-endurance](docs/changes/2026-12-18-ignite-city-endurance.md) — Se registran una hora de conducción, los picos al cambiar de sector y la memoria tras cerrar la ciudad. / Record one hour of driving, sector frame intervals and browser memory after closing the city.

- [2026-12-17-ignite-rtx-integration](docs/changes/2026-12-17-ignite-rtx-integration.md) — Se registra la integración de IGNITE con sus pruebas, límites y hoja de ruta. / Record the IGNITE integration, verification, limitations and roadmap.

- [2026-12-17-pocket-endurance](docs/changes/2026-12-17-pocket-endurance.md) — Se registran una hora de resistencia y los treinta niveles de efectos en RTX. / Record one hour of endurance and thirty effect workloads on RTX.

- [2026-12-17-ignite-integration](docs/changes/2026-12-17-ignite-integration.md) — Se verifica el tiro cenital al integrar el SDK y se corrigen los metadatos de autoría y categoría del PR 30. / Verify top-down shots with the SDK and correct the authorship and category metadata of PR 30.
- [2026-12-16-ignite-audit](docs/changes/2026-12-16-ignite-audit.md) — Se documentan la arquitectura de IGNITE, los resultados reproducibles y los requisitos de validación que siguen abiertos. / Document IGNITE architecture, reproducible measurements and remaining validation requirements.
- [2026-12-15-governance](docs/changes/2026-12-15-governance.md) — Se exige un registro bilingüe por PR con autoría, pruebas y uso de IA. / Each PR requires a bilingual record of authorship, tests and AI use.
- [2026-12-15-rules-cpu-session](docs/changes/2026-12-15-rules-cpu-session.md) — Se documenta la sesión para terminar las reglas y jugar contra la CPU. / The session to finish the rules and play against the CPU is documented.

### Breaking Changes / Cambios incompatibles
