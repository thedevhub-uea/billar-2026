# Pocket Chaos e IGNITE · Informe de entrega

**INTEGRATION_PENDING. ¿Puede Santiago publicar Pocket Chaos mediante el procedimiento habitual de build de The Dev Hub y jugar online inmediatamente? NO, existen bloqueos concretos.** El build conjunto genera los dos artefactos. Hace falta operar el servicio, validar la pasarela HTTPS/WSS, la identidad y el almacenamiento y conectar el ciclo de actualización al de la web. El ordenador de Santiago se usó solo para desarrollo y pruebas.

## A · Trazabilidad

[Plan de 108 fases](PLAN.md) y [72 criterios](TEST_MATRIX.md), cada uno con evidencia, comando, alcance y responsable. La verificación se limita al entorno indicado. [Base](BASELINE.md) dd2a0c1e183ae9d3163ca3be55f4c9e6ae762b81. Se conservan las [76 fases de IGNITE](../rendering-multiplayer-performance/PLAN.md) y las [110 de multijugador y estabilidad](../pocket-chaos-multiplayer-stability/PLAN.md). Las instrucciones históricas de red privada se sustituyen para el producto.

## B · Producto

| Capacidad | Evidencia y límite |
| --- | --- |
| [Tres modalidades](data/menu.jpg) | Contra CPU, multijugador local y online. Se conservan progresión y mesa libre |
| CPU y dos humanos por turnos | [Duelos sin WebSocket](data/pocket-endurance-90.json), guardados y recuperación en las pruebas de navegador. Sin impacto en Elo |
| [Online](data/narrow.jpg) | Misma mesa 3D y solver, sala [privada](data/private.jpg), [pública](data/public.jpg), [partida rápida](data/matchmaking.jpg). Visitantes casuales y competición de cuentas |
| Identidad | Invitados temporales y firma de prueba con clave de un solo entorno. [Contrato de cuenta](INTEGRATION_CONTRACT.md) sin emisor real validado |
| [Tiro](data/shot-ranked.jpg) y [resultado](data/result-ranked.jpg) | Trayectoria y eventos oficiales, preferencias visuales por cliente, audio y aspecto sujetos a revisión humana |
| [Reconexión](data/restart.jpg) y revancha | Recarga, corte del servicio, expiración y abandono. Requiere credenciales de la pestaña y plaza vigente |
| [Historial](data/history.jpg), [estadísticas](data/stats.jpg) y [ranking](data/ranking.jpg) | Resultados idempotentes, historial de 90 días, Elo solo en rápida competitiva. SQLite con un escritor y volumen persistente |

## C y D · Publicar y recuperar

[Configuración inicial y publicaciones recurrentes](DEPLOYMENT.md), [sondas, diagnóstico y parada](OPERATIONS.md), [copia y rollback](ROLLBACK.md). Con Node 24.14.0 y pnpm 10.0.0, ejecutar `pnpm install --frozen-lockfile` y `pnpm release:check` en la estación de QA. La aceptación usa Playwright Firefox, Python 3 y OpenSSL 3. Para compilar y verificar sin abrir los navegadores, ejecutar `pnpm build:release` y `pnpm release:verify`.

Solo el contenido de .ignite/release/web/ es público. Conservar service/, service.env.example y release.json por separado. Tras completar el contrato de configuración, desde el directorio que contiene service/ ejecutar `node service/main.mjs migrate`, `node service/main.mjs verify` y `node service/main.mjs start`. El último comando necesita supervisión. El juego busca online/status y online/sync respecto de su ruta. La web estática se puede servir sin servicio para CPU y local.

## E y F · Motor y seguridad

[Método, mediciones y muestras](BENCHMARKS.md), [arquitectura](ARCHITECTURE.md) y [versiones](DECISIONS.md). Máximo de dos salas, doce conexiones y dos workers. Se conserva el SDK privado 0.1.0-alpha.4 opcional y la frecuencia de 480 Hz. La agregación de contactos repetitivos evita cortar la respuesta a un saque denso. El formato de checkpoints del laboratorio se conserva omitiendo los campos de identidad ausentes.

[Seguridad](SECURITY.md), [privacidad](PRIVACY.md), [riesgos](RISKS.md) y [límites](LIMITATIONS.md). La clave de instalación es necesaria incluso cuando no quedan salas abiertas. Los secretos se inyectan fuera del bundle. La autenticación de la sesión no presupone confianza en los comandos. Se rechazan resultados enviados por el cliente. Falta la validación del perímetro y del tratamiento de los datos. Mantener el acceso público cerrado.

## G y H · Reproducción y revisión

El [ensayo](../../../../scripts/online/acceptance.mjs) usa dos procesos Firefox, dos perfiles de confianza efímeros y una pasarela local en subruta. Incluye reinicio en mitad de una partida y verificación de una copia independiente. Las cuentas proceden del emisor de QA. Se conserva el [resultado con variación de Elo](data/acceptance-win.json). [Cinco navegadores](data/browsers.json) en juego privado, [consumidores](data/consumers.json) y [plantillas](data/starters.json). Las pruebas automatizadas no acreditan fidelidad artística o sonora.

Rama codex/ignite-rendering-multiplayer-performance. [PR 36](https://github.com/thedevhub-uea/billar-2026/pull/36) en borrador sin solicitudes de revisión por instrucción expresa. Obtener el SHA y los controles vigentes con `gh pr view 36 --json headRefOid,isDraft,reviewRequests` y `gh pr checks 36`. Comparar con `git rev-parse HEAD` y el campo sha del manifiesto generado para la entrega. El SHA del propio commit se consulta fuera de su árbol. GitHub ejecuta frontend, backend, secrets y contributions. El control HTTPS/WSS adicional es local. No se modificaron los workflows. Ver [registros de cambios y asistencia de IA](../../../../RELEASE_NOTES.md). No se creó una publicación, etiqueta o paquete público.

## I · Intervención externa

1. Operación debe confirmar los [requisitos](REQUIREMENTS.md), habilitar el ciclo de versiones en un entorno autorizado y comprobar TLS, disponibilidad, límites y restauración en su hardware.
2. Identidad, seguridad y privacidad deben validar emisor, revocación, segregación del origen, retención y custodia de claves. Realizar una prueba con dos ordenadores siguiendo [la guía](DEPLOYMENT.md).
3. Santiago debe coordinar revisión humana de código, licencias, accesibilidad y experiencia audiovisual antes de autorizar una publicación. Ver [continuación](RESUME.md).
