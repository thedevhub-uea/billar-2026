# Matriz de aceptación · 72 criterios

VERIFIED se refiere a la evidencia local delimitada en la fila. El responsable indicado debe confirmar la parte externa o manual cuando proceda. Los criterios de gobernanza sobre acciones no realizadas se basan en el alcance y el registro de trabajo. Un diff o un escáner por sí solos no pueden demostrar una negativa universal.

Partir de la [guía de instalación](DEPLOYMENT.md). Usar Node 24.14.0 y pnpm 10.0.0, ejecutar pnpm install --frozen-lockfile y pnpm build:release para pruebas de artefacto. Para el navegador de desarrollo ejecutar pnpm build:multiplayer. Para laboratorios y consumidores ejecutar pnpm prepare:labs y pnpm starters. Correr las campañas largas por separado para comparar tiempos. La sala pública se interrumpe deliberadamente en test:publication.

| Criterio | Alcance | Estado | Evidencia | Comando de verificación | Límite | Responsable |
| --- | --- | --- | --- | --- | --- | --- |
| PC-01 | Tres modalidades | VERIFIED | [Menú](data/menu.jpg) | `pnpm release:check` | Solo entorno local | QA |
| PC-02 | CPU sin servicio | VERIFIED | [Sin conexión](data/pocket-endurance-90.json) | `pnpm test:browser` | PWA precargada | QA |
| PC-03 | Dos personas en local | VERIFIED | [Duelos](../../../../tests/browser/game.spec.ts) | `pnpm test:browser` | Solo entorno local | QA |
| PC-04 | Local sin servicio | VERIFIED | [Sin conexión](data/pocket-endurance-90.json) | `pnpm release:check` | En un ordenador | QA |
| PC-05 | Mesa 3D online | VERIFIED | [Tiro](data/shot-ranked.jpg) | `pnpm release:check` | Solo entorno local | QA |
| PC-06 | Sin acceso LAN en producto | VERIFIED | [Menú](data/menu.jpg) | `pnpm release:check` | Laboratorio separado | QA |
| PC-07 | Sin pedir IP ni puerto | VERIFIED | [Acceso](data/narrow.jpg) | `pnpm release:check` | Ruta con barra final | Operación del club |
| PC-08 | Privadas | VERIFIED | [Invitación oculta](data/private.jpg) | `pnpm release:check` | Código de un uso | QA |
| PC-09 | Públicas | VERIFIED | [Listado](data/public.jpg) | `pnpm release:check` | Dos plazas | QA |
| PC-10 | Emparejamiento | VERIFIED | [Búsqueda](data/matchmaking.jpg) | `pnpm release:check` | Comunidad pequeña | QA |
| PC-11 | Reconexión | VERIFIED | [Tras reinicio](data/restart.jpg) | `pnpm release:check` | Dentro de gracia | QA |
| PC-12 | Revancha | VERIFIED | [Cinco navegadores](data/browsers.json) | `node scripts/multiplayer-browser.mjs chromium online nine` | Tras build:multiplayer | QA |
| PC-13 | Reglas compartidas | VERIFIED | [Pruebas](../../../../tests/duel-fixtures.test.ts) | `pnpm check` | Clásico en fixtures, Chaos también por WSS | QA |
| PC-14 | Audio, efectos y cámaras | IMPLEMENTED | [Mesa](data/shot-ranked.jpg) | `pnpm test:browser` | Falta escucha y revisión artística humana | Equipo audiovisual |
| ID-01 | Contrato de cuenta | INTEGRATION_PENDING | [Contrato](INTEGRATION_CONTRACT.md) | `pnpm test:online` | Firma de ensayo. Falta emisor real | Responsable de identidad |
| ID-02 | Invitados | VERIFIED | [Aceptación](data/acceptance.json) | `pnpm release:check` | Sesión temporal | Responsable de identidad |
| ID-03 | Permisos en servidor | VERIFIED | [Servicio](../../../../scripts/online/service.test.mjs) | `pnpm test:online` | Autoridad interna | QA |
| ID-04 | Sesiones y rotación | VERIFIED | [Servicio](../../../../scripts/online/service.test.mjs) | `pnpm test:online` | Revocación global externa sin validar | Responsable de identidad |
| DATA-01 | Persistencia | VERIFIED | [Servicio](../../../../scripts/online/service.test.mjs) | `pnpm test:online` | Un escritor | Operación del club |
| DATA-02 | Recuperación | VERIFIED | [Aceptación](data/acceptance.json) | `pnpm release:check` | Copia local y caída de proceso | Operación del club |
| DATA-03 | Historial | VERIFIED | [Historial](data/history.jpg) | `pnpm release:check` | 90 días | QA |
| DATA-04 | Estadísticas | VERIFIED | [Perfil](data/stats.jpg) | `pnpm release:check` | Solo online | QA |
| DATA-05 | Clasificación | VERIFIED | [Elo](data/acceptance-win.json) | `pnpm release:check` | Cuentas de prueba | Responsable de identidad |
| DATA-06 | Resultado oficial | VERIFIED | [Resultado](data/result-ranked.jpg) | `pnpm multiplayer:test` | Solver de servidor | QA |
| DATA-07 | Idempotencia | VERIFIED | [Servicio](../../../../scripts/online/service.test.mjs) | `pnpm test:online` | Transacción local | QA |
| DATA-08 | CPU y local sin rating | VERIFIED | [Sin conexión](data/pocket-endurance-90.json) | `node scripts/pocket-endurance.mjs 90` | Tras build:multiplayer, cero sockets | QA |
| PROD-01 | Web en subruta | VERIFIED | [Aceptación](data/acceptance.json) | `pnpm release:check` | Subruta de ensayo | Operación del club |
| PROD-02 | Servicio independiente | VERIFIED | [Manual](DEPLOYMENT.md) | `pnpm release:check` | Proceso en loopback | Operación del club |
| PROD-03 | Headless | VERIFIED | [Inspector](../../../../scripts/online/verify.mjs) | `pnpm release:verify` | Incluye matemáticas vectoriales | QA |
| PROD-04 | Build reproducible | VERIFIED | [Base](BASELINE.md) | `pnpm build:release` | Mismo runtime y lockfile | Operación del club |
| PROD-05 | Separación de artefactos | VERIFIED | [Manual](DEPLOYMENT.md) | `pnpm release:verify` | Publicar solo web/ | Operación del club |
| PROD-06 | Configuración | INTEGRATION_PENDING | [Contrato](INTEGRATION_CONTRACT.md) | `pnpm test:online` | Faltan parámetros gestionados reales | Operación del club |
| PROD-07 | Descubrimiento automático | VERIFIED | [Contrato](INTEGRATION_CONTRACT.md) | `pnpm release:check` | Mismo origen | Operación del club |
| PROD-08 | HTTPS y WSS | VERIFIED | [Aceptación](data/acceptance.json) | `pnpm release:check` | Certificado y proxy de pruebas | Operación del club |
| PROD-09 | Proceso vivo | VERIFIED | [Aceptación](data/acceptance.json) | `pnpm release:check` | Sonda interna | Operación del club |
| PROD-10 | Preparación y drenaje | VERIFIED | [Aceptación](data/acceptance.json) | `pnpm release:check` | Sonda interna | Operación del club |
| PROD-11 | Migraciones | VERIFIED | [Servicio](../../../../scripts/online/service.test.mjs) | `pnpm test:online` | Esquemas 0, 1 y 2 | Operación del club |
| PROD-12 | Rollback | IMPLEMENTED | [Reversión](ROLLBACK.md) | `pnpm release:check` | Base restaurada en versión compatible. Falta ejercicio entre versiones en destino | Operación del club |
| PROD-13 | Guía de publicación | VERIFIED | [Manual](DEPLOYMENT.md) | `pnpm release:check` | Revisar con el operador | Santiago |
| PROD-14 | Simulación completa | VERIFIED | [Aceptación](data/acceptance.json) | `pnpm release:check` | Dos procesos Firefox, un equipo | QA |
| PROD-15 | Independencia del PC | INTEGRATION_PENDING | [Contrato](INTEGRATION_CONTRACT.md) | `pnpm release:check` | Servicio autocontenido. Falta anfitrión real | Operación del club |
| PROD-16 | Requisitos externos | INTEGRATION_PENDING | [Capacidades](REQUIREMENTS.md) | `pnpm release:check` | Validar capacidades en destino | Operación del club |
| PROD-17 | Sin instalación para jugadores | VERIFIED | [Acceso](data/narrow.jpg) | `pnpm release:check` | Navegador compatible | QA |
| SEC-01 | Secretos fuera de web | VERIFIED | [Seguridad](SECURITY.md) | `gitleaks dir --redact .ignite/release` | Escáner y lista de ficheros, sin certificación | Seguridad |
| SEC-02 | Permisos por recurso | VERIFIED | [Servicio](../../../../scripts/online/service.test.mjs) | `pnpm test:online` | Solo entorno local | QA |
| SEC-03 | Esquemas cerrados | VERIFIED | [Servicio](../../../../scripts/online/service.test.mjs) | `pnpm test:online` | Solo entorno local | QA |
| SEC-04 | Límites | VERIFIED | [Admisión](data/admission.json) | `node scripts/online/admission.mjs` | Solicitudes de prueba locales | Operación del club |
| SEC-05 | Replay | VERIFIED | [Servicio](../../../../scripts/online/service.test.mjs) | `pnpm test:online` | Nonce, secuencia y revisión | QA |
| SEC-06 | Suplantación | VERIFIED | [Servicio](../../../../scripts/online/service.test.mjs) | `pnpm test:online` | Requiere pasarela de confianza | Responsable de identidad |
| SEC-07 | Revocación | VERIFIED | [Servicio](../../../../scripts/online/service.test.mjs) | `pnpm test:online` | Local al servicio | Responsable de identidad |
| SEC-08 | Protección de ranking | VERIFIED | [Servicio](../../../../scripts/online/service.test.mjs) | `pnpm test:online` | Sigue siendo posible la colusión | Moderación |
| SEC-09 | Política CSP | VERIFIED | [Contrato](INTEGRATION_CONTRACT.md) | `pnpm release:check` | Validar cabeceras reales | Operación del club |
| SEC-10 | TLS verificado | VERIFIED | [Contrato](INTEGRATION_CONTRACT.md) | `pnpm release:check` | CA efímera en perfiles de QA | Operación del club |
| SEC-11 | Riesgos documentados | VERIFIED | [Riesgos](RISKS.md) | `pnpm audit` | Revisión humana antes de exponer | Seguridad |
| SEC-12 | Confidencialidad | VERIFIED | [Seguridad](SECURITY.md) | `gitleaks git --redact` | Revisión del diff y límites de escaneo | Santiago |
| ENG-01 | 480 Hz | VERIFIED | [Solver](../../../../src/adapters/ignite/duel-authority.ts) | `pnpm check` | Independiente del tick de 30 Hz | QA |
| ENG-02 | SDK generalista | VERIFIED | [Diseño](ARCHITECTURE.md) | `pnpm test:consumers` | Tras prepare:labs | QA |
| ENG-03 | Red opcional | VERIFIED | [Plantillas](data/consumers.json) | `pnpm test:consumers` | Tras prepare:labs | QA |
| ENG-04 | Consumidores independientes | VERIFIED | [Iniciadores](data/starters.json) | `pnpm test:starters` | Tras starters | QA |
| ENG-05 | Regresiones cubiertas | VERIFIED | [CI](https://github.com/thedevhub-uea/billar-2026/pull/36/checks) | `pnpm check` | Controles adicionales locales | QA |
| ENG-06 | Benchmarks | VERIFIED | [Mediciones](BENCHMARKS.md) | `node scripts/multiplayer-campaign.mjs 0 1 mixed club` | Latencia inyectada, sin WAN | QA |
| ENG-07 | Admisión | VERIFIED | [Mediciones](BENCHMARKS.md) | `node scripts/multiplayer-campaign.mjs 3600 2 mixed club` | Repetir en hardware de destino | Operación del club |
| ENG-08 | Regresiones publicadas | VERIFIED | [Mediciones](BENCHMARKS.md) | `pnpm test:labs` | Pico urbano sin causa probada | QA |
| ENG-09 | Estabilidad de juego | VERIFIED | [Mediciones](BENCHMARKS.md) | `pnpm release:check` | Validación acotada al equipo de pruebas | QA |
| GOV-01 | Autoría | VERIFIED | [Cambios](../../../changes/) | `git log --format=fuller dd2a0c1..HEAD` | Commits de esta intervención | Santiago |
| GOV-02 | Asistencia IA | VERIFIED | [Notas](../../../../RELEASE_NOTES.md) | `python -B scripts/contributions.py origin/main` | Esfuerzo no verificable | Santiago |
| GOV-03 | Sin cambios externos de infraestructura | VERIFIED | [Alcance](BASELINE.md) | `git diff --stat dd2a0c1..HEAD` | Registro de intervención, no auditoría externa | Santiago |
| GOV-04 | Sin contratación | VERIFIED | [Operación](OPERATIONS.md) | `git diff --stat dd2a0c1..HEAD` | Sin servicios contratados por esta intervención | Santiago |
| GOV-05 | Solo entorno controlado | VERIFIED | [Aceptación](data/acceptance.json) | `pnpm release:check` | Ensayo local | Santiago |
| GOV-06 | Sin fusión | VERIFIED | [CI](https://github.com/thedevhub-uea/billar-2026/pull/36/checks) | `gh pr view 36 --json state,isDraft` | Verificar en GitHub | Santiago |
| GOV-07 | Actualización de PR | VERIFIED | [CI](https://github.com/thedevhub-uea/billar-2026/pull/36/checks) | `gh pr view 36 --json headRefOid,isDraft,reviewRequests` | Borrador por instrucción expresa | Santiago |
| GOV-08 | Evidencia reproducible | VERIFIED | [Mediciones](BENCHMARKS.md) | `pnpm release:check` | Firefox, Python y OpenSSL requeridos | QA |
