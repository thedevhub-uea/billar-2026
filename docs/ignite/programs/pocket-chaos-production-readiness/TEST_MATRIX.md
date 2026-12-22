# Matriz de aceptación · 72 criterios

**67 PASS** · **0 FAIL** · **4 BLOCKED** · **1 NOT RUN** · **0 NOT APPLICABLE**

- **PASS:** comprobado en un entorno local o aislado, con el alcance indicado. No significa validado en producción.
- **BLOCKED:** depende de algo que no está en este repositorio.
- **NOT RUN:** no se ha hecho.

El SHA es el del commit probado. Los posteriores solo cambian documentación y herramientas de prueba, y generan un artefacto con el mismo contenido. Se comprueba con la huella que imprime `pnpm release:verify`.

Preparación: Node 24.14.0 o 22, pnpm 10.0.0, `pnpm install --frozen-lockfile` y `pnpm build:release`.

| ID | Requisito | Estado | Evidencia | Reproducción | SHA | Límite | Responsable |
| --- | --- | --- | --- | --- | --- | --- | --- |
| PC-01 | Tres modalidades | PASS | [Menú](data/menu.jpg) | `pnpm test:publication` | 3a5ef64 | — | QA |
| PC-02 | CPU sin servicio | PASS | [Sin conexión](data/pocket-endurance-90.json) | `node scripts/pocket-endurance.mjs 90` | 3a5ef64 | En la plataforma, con la página ya abierta | QA |
| PC-03 | Dos personas en local | PASS | [Duelos](../../../../tests/browser/game.spec.ts) | `pnpm test:browser` | 3a5ef64 | — | QA |
| PC-04 | Local sin servicio | PASS | [Sin conexión](data/pocket-endurance-90.json) | `node scripts/pocket-endurance.mjs 90` | 3a5ef64 | En la plataforma, con la página ya abierta | QA |
| PC-05 | Mesa 3D online | PASS | [Tiro](data/shot-ranked.jpg) | `pnpm test:publication` | 3a5ef64 | — | QA |
| PC-06 | Sin acceso LAN en producto | PASS | [Menú](data/menu.jpg) | `pnpm test:publication` | 3a5ef64 | El laboratorio LAN sigue aparte | QA |
| PC-07 | Sin pedir IP ni puerto | PASS | [Acceso](data/narrow.jpg) | `pnpm test:publication` | 3a5ef64 | — | QA |
| PC-08 | Salas privadas | PASS | [Tres motores](data/platform.json) | `pnpm test:platform` | 3a5ef64 | Código de un uso | QA |
| PC-09 | Salas públicas | PASS | [Listado](data/public.jpg) | `pnpm test:publication` | 3a5ef64 | Dos salas como máximo | QA |
| PC-10 | Emparejamiento | PASS | [Tres motores](data/platform.json) | `pnpm test:platform` | 3a5ef64 | — | QA |
| PC-11 | Reconexión | PASS | [Tres motores](data/platform.json) | `pnpm test:platform` | 3a5ef64 | Dentro de los 90 s de reserva | QA |
| PC-12 | Revancha | PASS | [Cinco navegadores](data/browsers.json) | `node scripts/multiplayer-browser.mjs chrome online nine` | 3a5ef64 | Tras `pnpm build:multiplayer` | QA |
| PC-13 | Reglas compartidas | PASS | [Pruebas](../../../../tests/duel-fixtures.test.ts) | `pnpm check` | 3a5ef64 | — | QA |
| PC-14 | Audio, efectos y cámaras | NOT RUN | [Mesa](data/shot-ranked.jpg) | Revisión humana | — | Las pruebas automáticas pasan. Falta escucharlo y verlo | Equipo audiovisual |
| ID-01 | Cuenta real del club | BLOCKED | [Contrato](INTEGRATION_CONTRACT.md#cuentas-del-club) | `pnpm test:online` | 3a5ef64 | Verificador probado con claves de ensayo. La plataforma no comunica la identidad | Junta y plataforma |
| ID-02 | Invitados | PASS | [Aceptación](data/acceptance.json) | `pnpm test:publication` | 3a5ef64 | Identidad temporal | QA |
| ID-03 | Permisos en servidor | PASS | [Servicio](../../../../scripts/online/service.test.mjs) | `pnpm test:online` | 3a5ef64 | — | QA |
| ID-04 | Sesiones y rotación | PASS | [Servicio](../../../../scripts/online/service.test.mjs) | `pnpm test:online` | 3a5ef64 | — | QA |
| DATA-01 | Persistencia | PASS | [Ensayo](data/rehearsal.json) | `pnpm test:online` | 3a5ef64 | Un solo proceso escritor | QA |
| DATA-02 | Recuperación | PASS | [Proceso](../../../../scripts/online/serve.test.mjs) | `pnpm test:online` | 3a5ef64 | Copias en el mismo disco | Administrador del servidor |
| DATA-03 | Historial | PASS | [Historial](data/history.jpg) | `pnpm test:publication` | 3a5ef64 | 90 días | QA |
| DATA-04 | Estadísticas | PASS | [Perfil](data/stats.jpg) | `pnpm test:publication` | 3a5ef64 | Solo online | QA |
| DATA-05 | Clasificación | PASS | [Elo](data/acceptance.json) | `pnpm test:publication` | 3a5ef64 | Con cuentas de ensayo. En la plataforma depende de ID-01 | QA |
| DATA-06 | Resultado oficial | PASS | [Resultado](data/result-ranked.jpg) | `pnpm multiplayer:test` | 3a5ef64 | — | QA |
| DATA-07 | Idempotencia | PASS | [60 minutos](data/soak-container-3600.json) | `pnpm test:online` | 3a5ef64 | — | QA |
| DATA-08 | CPU y local sin rating | PASS | [Sin conexión](data/pocket-endurance-90.json) | `node scripts/pocket-endurance.mjs 90` | 3a5ef64 | — | QA |
| PROD-01 | Web en subruta | PASS | [Ensayo](data/rehearsal.json) | `pnpm test:platform` | 3a5ef64 | Ruta real en un servidor aislado | Administrador del servidor |
| PROD-02 | Servicio en ejecución gestionada | PASS | [Ensayo](data/rehearsal.json) | `pnpm test:online` | 3a5ef64 | Un proceso, supervisado por Docker | Administrador del servidor |
| PROD-03 | Sin dependencias gráficas | PASS | [Inspector](../../../../scripts/online/verify.mjs) | `pnpm release:verify` | 3a5ef64 | — | QA |
| PROD-04 | Build reproducible | PASS | [Dos builds](data/builds.json) | `pnpm build:release` | 3a5ef64 | Entre sistemas cambian seis nombres de archivo y dos detalles de `sw.js` | QA |
| PROD-05 | Contenido del artefacto | PASS | [Inspector](../../../../scripts/online/verify.mjs) | `pnpm release:verify` | 3a5ef64 | Lista cerrada de archivos | QA |
| PROD-06 | Configuración | PASS | [Ensayo](data/rehearsal.json) | `pnpm test:online` | 3a5ef64 | Panel real en un servidor aislado. Los valores definitivos los pone el club | Administrador del panel |
| PROD-07 | Descubrimiento automático | PASS | [Contrato](INTEGRATION_CONTRACT.md) | `pnpm test:platform` | 3a5ef64 | — | QA |
| PROD-08 | HTTPS y WSS | PASS | [Ensayo](data/rehearsal.json) | `pnpm test:publication` | 3a5ef64 | Con certificados de ensayo | Administrador del servidor |
| PROD-09 | Proceso vivo | PASS | [Proceso](../../../../scripts/online/serve.test.mjs) | `pnpm test:online` | 3a5ef64 | Sonda interna | QA |
| PROD-10 | Preparación y drenaje | PASS | [Proceso](../../../../scripts/online/serve.test.mjs) | `pnpm test:online` | 3a5ef64 | — | QA |
| PROD-11 | Migraciones | PASS | [Servicio](../../../../scripts/online/service.test.mjs) | `pnpm test:online` | 3a5ef64 | Esquemas 1 y 2 al 3, con copia previa | QA |
| PROD-12 | Vuelta atrás | PASS | [Ensayo](data/rehearsal.json) | [Procedimiento](ROLLBACK.md) | 3a5ef64 | Entre dos entregas con el mismo esquema | Administrador del panel |
| PROD-13 | Guía de publicación | PASS | [Guía](DEPLOYMENT.md) | [Guía](DEPLOYMENT.md) | 3a5ef64 | Seguida en el ensayo, no en el servidor real | Administrador del panel |
| PROD-14 | Simulación completa de 20 pasos | PASS | [Ensayo](data/rehearsal.json) | [Descripción](PLATFORM.md#ensayo-en-un-servidor-aislado) | 3a5ef64 | En un servidor aislado, no en el del club | QA |
| PROD-15 | Independencia del ordenador del desarrollador | BLOCKED | [Ensayo](data/rehearsal.json) | [Guía](DEPLOYMENT.md) | — | Demostrada en el ensayo. Falta el servidor real | Administrador del servidor |
| PROD-16 | Requisitos externos | BLOCKED | [Capacidades](REQUIREMENTS.md) | [Nginx](PLATFORM.md#cambio-imprescindible-en-nginx) | — | Falta el reenvío de WebSocket en Nginx y comprobar Cloudflare | Administrador del servidor |
| PROD-17 | Sin instalación para jugadores | PASS | [Tres motores](data/platform.json) | `pnpm test:platform` | 3a5ef64 | — | QA |
| SEC-01 | Secretos fuera de la web | PASS | [Seguridad](SECURITY.md) | `gitleaks dir --redact .ignite/release` | 3a5ef64 | — | QA |
| SEC-02 | Permisos por recurso | PASS | [Servicio](../../../../scripts/online/service.test.mjs) | `pnpm test:online` | 3a5ef64 | — | QA |
| SEC-03 | Esquemas cerrados | PASS | [Servicio](../../../../scripts/online/service.test.mjs) | `pnpm test:online` | 3a5ef64 | — | QA |
| SEC-04 | Límites | PASS | [Admisión](data/admission.json) | `node scripts/online/admission.mjs` | 3a5ef64 | La saturación distribuida depende de Cloudflare | QA |
| SEC-05 | Repetición de mensajes | PASS | [Servicio](../../../../scripts/online/service.test.mjs) | `pnpm test:online` | 3a5ef64 | — | QA |
| SEC-06 | Suplantación | PASS | [Servicio](../../../../scripts/online/service.test.mjs) | `pnpm test:online` | 3a5ef64 | Las cuentas requieren un proxy de confianza | QA |
| SEC-07 | Revocación | PASS | [Servicio](../../../../scripts/online/service.test.mjs) | `pnpm test:online` | 3a5ef64 | Interna del servicio. La de cuentas depende de ID-01 | QA |
| SEC-08 | Protección de la clasificación | PASS | [Servicio](../../../../scripts/online/service.test.mjs) | `pnpm test:online` | 3a5ef64 | La colusión sigue siendo posible | Junta |
| SEC-09 | Política CSP | PASS | [Tres motores](data/platform.json) | `pnpm test:platform` | 3a5ef64 | Con la política exacta de la plataforma | QA |
| SEC-10 | TLS verificado | PASS | [Aceptación](data/acceptance.json) | `pnpm test:publication` | 3a5ef64 | Autoridad de ensayo | Administrador del servidor |
| SEC-11 | Riesgos documentados | PASS | [Riesgos](RISKS.md) | `pnpm audit` | 3a5ef64 | Falta revisión humana | Junta |
| SEC-12 | Confidencialidad | PASS | [Seguridad](SECURITY.md) | `gitleaks git --redact` | 3a5ef64 | — | QA |
| ENG-01 | Solver a 480 Hz | PASS | [Solver](../../../../src/adapters/ignite/duel-authority.ts) | `pnpm check` | 3a5ef64 | — | QA |
| ENG-02 | SDK generalista | PASS | [Suites](data/suites.json) | `pnpm test:consumers` | 3a5ef64 | Tras `pnpm prepare:labs` | QA |
| ENG-03 | Red opcional | PASS | [Suites](data/suites.json) | `pnpm test:consumers` | 3a5ef64 | Tras `pnpm prepare:labs` | QA |
| ENG-04 | Consumidores independientes | PASS | [Suites](data/suites.json) | `pnpm test:starters` | 3a5ef64 | Tras `pnpm starters` | QA |
| ENG-05 | Regresiones cubiertas | PASS | [CI](https://github.com/thedevhub-uea/billar-2026/pull/36/checks) | `pnpm check` | 3a5ef64 | — | QA |
| ENG-06 | Mediciones de red | PASS | [Mediciones](BENCHMARKS.md#red) | `node scripts/multiplayer-campaign.mjs 0 1 mixed club` | 3a5ef64 | Latencia simulada, sin Internet real | QA |
| ENG-07 | Rendimiento en el servidor real | BLOCKED | [Mediciones](BENCHMARKS.md#límites-de-la-plataforma) | `node scripts/online/soak.mjs 60` | — | Medido con los límites de la plataforma en x86-64, no en la Raspberry Pi | Administrador del servidor |
| ENG-08 | Laboratorios del motor | PASS | [Suites](data/suites.json) | `pnpm test:labs` | 3a5ef64 | Pico urbano histórico sin causa probada | QA |
| ENG-09 | Estabilidad durante 60 minutos | PASS | [60 minutos](data/soak-container-3600.json) | `node scripts/online/soak.mjs 3600 <imagen>` | 3a5ef64 | Con los límites de la plataforma, en x86-64 | QA |
| GOV-01 | Autoría | PASS | [Cambios](../../../changes/) | `git log --format=fuller dd2a0c1..HEAD` | HEAD | — | Santiago |
| GOV-02 | Asistencia de IA | PASS | [Notas](../../../../RELEASE_NOTES.md) | `python -B scripts/contributions.py origin/main` | HEAD | — | Santiago |
| GOV-03 | Sin cambios en producción | PASS | [Alcance](AUDIT.md) | `git diff --stat dd2a0c1..HEAD` | HEAD | Registro de lo hecho, no auditoría externa | Santiago |
| GOV-04 | Sin contratación | PASS | [Requisitos](REQUIREMENTS.md) | `git diff --stat dd2a0c1..HEAD` | HEAD | — | Santiago |
| GOV-05 | Solo entornos controlados | PASS | [Plataforma](PLATFORM.md) | — | HEAD | — | Santiago |
| GOV-06 | Sin fusión | PASS | [CI](https://github.com/thedevhub-uea/billar-2026/pull/36/checks) | `gh pr view 36 --json state,isDraft` | HEAD | — | Santiago |
| GOV-07 | PR actualizado en borrador | PASS | [CI](https://github.com/thedevhub-uea/billar-2026/pull/36/checks) | `gh pr view 36 --json headRefOid,isDraft,reviewRequests` | HEAD | — | Santiago |
| GOV-08 | Evidencia reproducible | PASS | [Datos](data/) | `pnpm release:check` | 3a5ef64 | Requiere Firefox, Python 3 y OpenSSL 3 | QA |
