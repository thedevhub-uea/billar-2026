# Pocket Chaos e IGNITE · Informe de aceptación

**RELEASE CANDIDATE — EXTERNAL VALIDATION PENDING**

**Código validado: `3a5ef64d8e365f1666b5f1655922d37922a5e023`.** Los commits posteriores solo cambian documentación y herramientas de prueba. La entrega conserva el mismo contenido: 53 archivos, huella `763a3d5e45804232` en Windows y `f5b57a31d9b7cff4` en Linux.

**¿Se puede publicar en The Dev Hub y jugar online?** Sí, después de que el administrador del servidor añada [dos líneas a Nginx](PLATFORM.md#cambio-imprescindible-en-nginx) y siga la [guía](DEPLOYMENT.md). CPU y local funcionan incluso sin ese cambio. No se ha desplegado nada.

**¿Se puede fusionar el PR?** Por la parte técnica, sí. Falta la revisión humana que exige el repositorio. Ver el [veredicto](#veredicto-sobre-la-fusión).

## Resultado

**67 PASS** · **0 FAIL** · **4 BLOCKED** · **1 NOT RUN** · **0 NOT APPLICABLE** en la [matriz de 72 criterios](TEST_MATRIX.md).

| Suite sobre `3a5ef64` | Resultado | Duración |
| --- | --- | --- |
| Lint, tipos y pruebas unitarias | PASS. 311 pruebas | 20 s |
| Formato | PASS | 5 s |
| Servicio y proceso publicado | PASS. 35 pruebas | 28 s |
| Contenido del artefacto | PASS | 1 s |
| Política de la plataforma en Chromium, Firefox y WebKit | PASS. Partida, recarga, caída y emparejamiento | 109 s |
| HTTPS verificado con dos Firefox | PASS. 4 partidas y restauración | 128 s |
| Admisión | PASS. 8 ráfagas | 71 s |
| Laboratorio LAN | PASS. 8 pruebas | 24 s |
| Juego en navegador, desarrollo | PASS. 18 pruebas | 120 s |
| Juego en navegador, producción | PASS. 18 pruebas | 120 s |
| Laboratorios en tres motores | PASS. 63 pruebas | 143 s |
| Laboratorios D3D11 | PASS. 21 pruebas | 46 s |
| Consumidores independientes del SDK | PASS | 53 s |
| Plantillas | PASS | 47 s |
| CPU y local sin servicio | PASS. 36 partidas, sin conexiones de red | 195 s |
| Dos mesas durante 60 minutos con los límites de la plataforma | PASS. 586 partidas, 0 divergencias, 0 errores | 60 min |
| Lo mismo con el equipo saturado al principio | PASS. 570 partidas, 0 divergencias, 0 errores | 60 min |
| Lo mismo sin límites de recursos ni reinicios | PASS. 606 partidas, 0 divergencias, 0 errores | 60 min |
| Lo mismo con tres caídas forzadas del proceso | PASS. 601 partidas, 0 divergencias, 0 errores | 60 min |
| Builds limpios | Idénticos en Windows (2) y en Linux (2). Entre sistemas solo cambian seis nombres de archivo y dos detalles de `sw.js` | — |
| Búsqueda de tiros que no terminan | PASS. 86 215 tiros al azar, ninguno rechazado | 5,5 min |
| Cinco navegadores, partida con revancha | PASS en Chromium, Chrome, Edge, Firefox y WebKit | 5 min |
| Secretos, dependencias y flujos de CI | PASS. Gitleaks, `pnpm audit` y actionlint sin avisos | — |

Las suites, en un checkout limpio. [Datos](data/suites.json). Las cuatro de navegador se repitieron con el equipo sin carga: la de los tres motores había fallado una vez mientras otras pruebas lo saturaban, porque la CPU del juego agotó su tiempo para pensar. No se cambió ningún tiempo límite. El [ensayo de publicación](data/rehearsal.json) pasó los 20 pasos seguidos con el código real de la plataforma y la entrega compilada por GitHub Actions, incluida la actualización con una partida en curso.

## Un candidato descartado

El candidato anterior, `dc63a99`, pasó todas las suites, pero **falló una campaña de 60 minutos**: el servidor rechazó un tiro legal. La causa, casi con certeza, es que una bola quieta sobre la madera de la banda nunca terminaba el tiro. Se ha visto una vez en 17 418 tiros de campaña y otra en 236 640 simulados. También anulaba el tiro en CPU y local. Está corregido, con dos pruebas que fallan con el código anterior, y toda la validación se repitió desde cero. [Análisis completo](AUDIT.md#bola-quieta-sobre-la-madera).

## Qué cambia respecto a lo recibido

| | Recibido `36b6c59` | Candidato |
| --- | --- | --- |
| Publicable en la plataforma | No. Dos procesos, y la página no arrancaba en el `sandbox` | Sí, un proceso |
| Recuperación ante fallos | Manual | Automática, con copias y restauración verificada |
| Jugador que no tira | Bloqueaba la sala hasta 2 h | Pierde a los 180 s |
| Respuesta perdida al reconectar | Perdía la partida | Conserva la plaza |
| Bola quieta sobre la madera | Tiro anulado | Falta por bola fuera de la mesa |
| Pruebas unitarias / de servicio | 292 / 18 | 311 / 35 |
| Cobertura de sentencias | 39,62 % | 40,51 % |

Detalle en la [auditoría](AUDIT.md) y las [mediciones](BENCHMARKS.md).

## Límites conocidos

- Online depende del cambio en Nginx y de Cloudflare, sin comprobar.
- Solo invitados. La plataforma no comunica la cuenta del club, así que no hay Elo para jugadores reales.
- Dentro del `sandbox`, el progreso y los ajustes se pierden al cerrar la pestaña.
- Dos salas y doce conexiones, en un solo proceso.
- Con 0,5 CPU, la confirmación de un tiro llegó a 0,9 s en condiciones normales y a 5,5 s con el equipo de pruebas saturado. [Análisis](BENCHMARKS.md#la-espera-de-55-segundos).
- Ninguna medida procede de la Raspberry Pi, de Internet, de Safari ni de un móvil.

La lista completa está en [LIMITATIONS](LIMITATIONS.md) y los riesgos en [RISKS](RISKS.md).

## Validación externa pendiente

| Qué | Por qué | Quién | Se acepta si… |
| --- | --- | --- | --- |
| Reenvío de WebSocket | Nginx no lo hace hoy | Administrador del servidor | Se crea una sala privada desde la web publicada |
| WebSocket en Cloudflare | No hay acceso desde aquí | Administrador de Cloudflare | Lo mismo, desde fuera de la red del club |
| Rendimiento en la Raspberry Pi | No hay acceso desde aquí | Administrador del servidor | Dos partidas a la vez, sin reinicios del contenedor y con respuesta inferior a 2 s tras cada tiro |
| Dos equipos en redes distintas | Solo se ha probado en un equipo | Dos personas del club | Una partida completa, con un corte de red y revancha |
| Safari y móviles | WebKit automatizado no equivale a Safari | Personas con esos equipos | Partida contra CPU y online completas |
| Cuentas del club | La plataforma no comunica la identidad | Junta y plataforma | Existe un emisor y se revoca una sesión |
| Audio, aspecto, accesibilidad, privacidad y seguridad | Requiere criterio humano | Equipo y junta | Revisión firmada en el PR |

El procedimiento de cada paso técnico está en [DEPLOYMENT](DEPLOYMENT.md).

## Veredicto sobre la fusión

**Preparado para revisión y, tras ella, para fusionarse. No debe fusionarse todavía.**

- **A favor:** no quedan defectos conocidos críticos, altos ni medios que se puedan corregir en el código. Todas las pruebas automáticas pasan sobre un mismo commit y fusionar no despliega nada.
- **Falta:** que una persona revise y entienda el código, la revisión de otro grupo que pide el repositorio y la aprobación expresa de Santiago.
- **No bloquea la fusión, sí la apertura al público:** la validación externa de la tabla anterior.

El [PR 36](https://github.com/thedevhub-uea/billar-2026/pull/36) sigue en borrador, sin revisiones solicitadas. **No hay ningún PR en la plataforma**: su código no necesita cambios. Orden recomendado:

1. Revisión humana del PR 36.
2. Fusión en `main`. No despliega nada: el flujo `Deploy` está apagado mientras no exista la variable `DEPLOY_ENABLED`, y la web pública solo cambia cuando el panel sincroniza una entrega.
3. Cambio en Nginx.
4. *Release branch* en GitHub Actions y configuración en el panel.

## Evidencias

| Qué | Dónde |
| --- | --- |
| Suites y repetición sin carga | [suites.json](data/suites.json) |
| Campañas de 60 minutos | [contenedor](data/soak-container-3600.json), [contenedor con el equipo saturado](data/soak-container-busy.json), [sin límites](data/soak-3600.json), [con caídas](data/soak-crashes.json) y [registros, también el de la fallida](data/campaigns/) |
| Bola quieta sobre la madera | [Tiros, búsqueda y trazas](data/ball-on-the-wood.json), [regresiones con el código anterior y el nuevo](data/campaigns/regression.txt) |
| Ensayo de publicación | [rehearsal.json](data/rehearsal.json) |
| Motores y navegadores | [platform.json](data/platform.json), [browsers.json](data/browsers.json), [acceptance.json](data/acceptance.json) |
| Red, memoria y admisión | [Mediciones](BENCHMARKS.md), [red](data/service-candidate-0-mixed.json), [memoria](data/live-memory.json), [admisión](data/admission.json) |
| Builds | [builds.json](data/builds.json) |
| CI | [Comprobaciones del PR 36](https://github.com/thedevhub-uea/billar-2026/pull/36/checks) |
