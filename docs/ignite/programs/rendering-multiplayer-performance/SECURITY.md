# Seguridad / Security · local only

ES · Este servidor es para dos pestañas o carga sintética en la misma máquina. Conserva el juego local, Django, la PWA y los controles de producción separados. El cliente admite ws en loopback o wss. El servidor de ejemplo solo escucha en 127.0.0.1. No usar proxy público ni datos reales.

EN · Use this server for two tabs or synthetic traffic on one machine. It stays separate from the local game, Django, PWA and production controls. The client accepts loopback ws or wss. The example listens only on 127.0.0.1. Avoid public proxies and real personal data.

| Superficie / Surface | Control | Riesgo restante / Residual risk |
| --- | --- | --- |
| Upgrade | Host + Origin exactos, /sync, 300 upgrades/s, 256 WS, 300 TCP, sin compresión / exact match, no compression | Otro proceso local puede declarar Origin. / Local processes can set Origin. |
| HTTP | CSP self, connect-src local, object-src none, frame-ancestors none, nosniff, CORP same-origin | Sin CORS adicional, sin cambios COOP/COEP ni requisito de SAB. / No new CORS, COOP/COEP or SAB requirement. |
| Mensajes / Messages | 2048 bytes, solo texto v1, campos cerrados, ejes finitos, 90 de ráfaga y 75/s / text v1 only, closed fields, finite axes, burst 90 then 75/s | El consumidor valida el contenido de action y event. / Applications validate game payloads. |
| Recursos / Resources | 8 movimientos pendientes, salida 128 KiB, entrada de cliente 64K caracteres, espera inicial 3 s, inactividad 10 s con sondeo cada segundo / eight queued moves, outbound cap, client frame character bound, polled timeouts | No sustituye cuotas por identidad. / No per-identity quotas. |
| Sesión / Session | Ticket de reanudación rotado, plaza retenida 10 s, reintento limitado, secreto de sala solo en memoria / rotated reconnect ticket, 10 s grace, bounded retries and in-memory room secret | Ticket en sessionStorage accesible al mismo origen. Sin cuentas ni revocación central. / Same-origin script access, no accounts or central revocation. |
| Mesa / Table | Hasta cuatro Workers, 128 MiB de old space por Worker, 10 s de plazo, revisión y turno, esquema estricto, resultado oficial del motor / up to four workers with V8 old-space cap and deadline, revision, turn, strict schema and server result | Un límite de old space no cubre toda la memoria nativa. / Native memory is outside this cap. |

ES · El servidor solo acepta ángulo, fuerza, giro, revisión y posición de blanca cuando corresponde. Nunca recibe puntuación, ganadores ni trayectoria oficial del cliente. El modo opcional IGNITE_CHECKPOINT=1 guarda solo table-aster en .ignite/table-aster.json con reemplazo por rename, sin tickets. El límite es 262144 caracteres y se comprueba el tamaño del archivo antes de leer. Reiniciar permite que otras plazas locales continúen el estado. No garantiza propiedad de la partida. Mantén desactivada la persistencia si el equipo es compartido.

EN · The server accepts angle, power, spin, revision and conditional cue placement. It computes scores, winners and final trajectories. IGNITE_CHECKPOINT=1 optionally saves only table-aster under .ignite/table-aster.json with atomic replacement and no tickets. The envelope is limited to 262144 characters with an on-disk size check before reading. New local seats can continue after restart. Recovery carries no identity guarantee. Leave persistence off on shared machines.

ES · Se revisaron las recomendaciones de [OWASP para WebSocket](https://cheatsheetseries.owasp.org/cheatsheets/WebSocket_Security_Cheat_Sheet.html) y el contrato [WebSocket del navegador](https://developer.mozilla.org/en-US/docs/Web/API/WebSocket). Antes de ampliar acceso hacen falta TLS, autenticación, permisos por recurso, revocación, protección de datos, observabilidad sin secretos y pruebas independientes de abuso. pnpm audit y pnpm audit --prod sin avisos conocidos en cb23459. Persiste DEP0169 en pnpm. La ausencia de avisos no acredita seguridad de producción.

EN · Reviewed OWASP WebSocket guidance and the browser contract linked above. Require TLS, authentication, resource permissions, revocation, data protection, secret-free telemetry and independent abuse testing before broadening access. Both audit scopes reported no known advisories on cb23459. pnpm still emits DEP0169. These checks do not certify production security.
