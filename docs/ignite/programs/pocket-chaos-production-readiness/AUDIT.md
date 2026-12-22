# Auditoría independiente del 21 de diciembre de 2026

Revisión del trabajo recibido en `36b6c59` y de los cambios locales que lo acompañaban. Cada defecto se reprodujo antes de corregirlo y tiene una prueba que lo cubre.

## Estado recibido

| Grupo | Contenido |
| --- | --- |
| Confirmado al repetirlo | Tres modalidades, autoridad del servidor a 480 Hz, salas, cola, revancha, historial, Elo, deltas del protocolo 2, build reproducible, laboratorios, consumidores del SDK y CI en verde |
| Implementado sin comprobar | Migración entre esquemas dentro del entorno real, copia con el servicio en marcha, respuesta del operador ante fallos |
| Incompleto | Integración con la plataforma. Se entregaban dos artefactos, un proceso sin supervisor y un contrato con requisitos supuestos |
| Regresiones | Cobertura de sentencias, de 39,92 % a 39,62 %. Ver [mediciones](BENCHMARKS.md#cobertura) |
| Validaciones invalidadas | Las que usaban una política de recursos propia en lugar de la real, y la resistencia de 60 minutos, anterior a los cambios de sesiones y de proceso |
| Bloqueos externos | Cuentas reales, cambio en Nginx, Cloudflare, medidas en la Raspberry Pi y dos equipos en redes distintas |

Los cambios locales sin registrar se conservaron íntegros en el commit `fb107bf`.

## Defectos corregidos

| Gravedad | Defecto | Efecto | Prueba |
| --- | --- | --- | --- |
| **Crítica** | La página no arrancaba dentro del `sandbox` que impone la plataforma: workers bloqueados, sin `sessionStorage` y con `Origin: null` rechazado | Ni CPU ni Online habrían funcionado publicados | `pnpm test:platform` |
| **Crítica** | El servicio necesitaba un segundo proceso y un puerto que la plataforma no ofrece | Online imposible de publicar | `serve.test.mjs` y [ensayo](data/rehearsal.json) |
| Alta | Si se perdía la respuesta que renovaba la credencial, el jugador quedaba fuera de su partida | Derrota por un corte de red | `a lost rotation reply does not cost the session or the seat` |
| Alta | Un jugador conectado que no tiraba bloqueaba la sala hasta dos horas. Con dos salas, dos personas dejaban sin servicio al club | Denegación de servicio trivial | `a stalled turn forfeits…` |
| Alta | Las salas de espera y los paneles abandonados ocupaban plaza sin límite | Igual que el anterior | `abandoned lobbies and dashboards free their shared capacity` |
| Alta | Una sola dirección podía ocupar las doce conexiones y agotar el registro de invitados | Igual que el anterior | `one address cannot hold every connection` |
| Alta | Un error de almacenamiento o de worker dejaba el servicio en mantenimiento hasta reiniciarlo a mano | Online caído sin aviso | `a storage failure keeps the site published…` |
| Alta | El primer tiro tras arrancar tardaba entre 5 y 9 s con poca CPU, cerca del límite que cancela el worker | Partidas anuladas en equipos modestos | Calentamiento en `runtime.mjs`, medido con cuotas de CPU |
| Alta | No había copias de seguridad automáticas ni restauración verificada | Pérdida de datos | `copies its data, survives a kill…` |
| Media | Una bola quieta sobre la madera de la banda no terminaba nunca el tiro. Ya ocurría antes de esta entrega. Lo reveló una campaña de 60 minutos | Tiro anulado en CPU y local, y rechazado en Online | `ends a shot when a ball comes to rest on the wood…` |
| Media | Con la carpeta de copias ilegible, el proceso caía al arrancar. Con el disco lleno, reintentaba y escribía en el registro cada segundo | Bucle de reinicios o registro sin fin | `keeps playing and stays quiet while copies cannot be written` |
| Media | Un cambio de esquema se aplicaba sin copia previa | Imposible volver a la versión anterior | `keeps seven daily copies…` |
| Media | Los perfiles de invitado sin resultados no se borraban | Crecimiento de datos sin finalidad | `guests without results are purged…` |
| Media | Las sondas internas respondían también a peticiones de Internet | Exposición innecesaria | `publishes only the manifest…` |
| Baja | Con una entrega dañada, una copia ausente o una clave cambiada, el operador solo recibía un mensaje genérico | Diagnóstico lento | `refuses to start from a modified release` |
| Baja | `confirm()` y el portapapeles fallaban en silencio dentro del `sandbox` | Botones sin efecto | `pnpm test:platform` |

No quedan defectos críticos, altos ni medios conocidos y reproducibles en el código. Los que dependen de terceros están en [RISKS](RISKS.md).

## Bola quieta sobre la madera

**Síntoma.** Una campaña de 60 minutos sobre `dc63a99` falló con un tiro rechazado de 7194. El servidor respondió `command` a un tiro legal y la partida se quedó esperando. El resto del servicio siguió funcionando.

**Causa raíz.** El simulador terminaba el tiro cuando toda bola visible estaba quieta y a la altura del paño. Una bola que salta y se para sobre la madera de la banda está quieta, pero 44,5 mm más arriba. La condición no se cumplía nunca y a los 60 s simulados el tiro se anulaba con «Shot did not settle». Ya ocurría antes de esta entrega y afectaba igual a CPU y local, donde el tiro se cancelaba.

**Frecuencia observada con `dc63a99`.**

| Origen | Tiros | Fallos |
| --- | --- | --- |
| Tres campañas con partidas completas | 17 418 | 1 |
| Búsqueda con tiros al azar | 236 640 | 1 |

**Con la corrección:** ningún rechazo en 28 356 tiros de cuatro campañas ni en 86 215 al azar. Por la rareza del caso, esas cifras acompañan a las regresiones, que lo reproducen siempre, pero no bastarían por sí solas.

Con dos casos solo se puede dar un orden de magnitud: aproximadamente uno de cada cien mil tiros.

**Atribución.** El fallo de la búsqueda es, sin duda, este. El de la campaña es una inferencia muy sólida: la prueba no guardó el mensaje, pero el tiro reproducido da el mismo código y exactamente la misma línea de traza en el worker publicado. Se descartaron una red de tronera que no se detiene, en 11 701 casos, y el giro prolongado de la blanca, que siempre termina.

**Corrección.** `3a5ef64`, en [game-physics.ts](../../../../src/adapters/ignite/game-physics.ts). Una bola quieta y apoyada por encima del paño ha terminado y está fuera de la mesa, igual que la que cae al suelo. Las reglas ya tenían esa falta, con bola en mano. El solver no cambia: 2173 tiros corrientes dan un resultado idéntico antes y después.

**Pruebas.** Dos regresiones, en el [simulador](../../../../tests/ignite/adapter.test.ts) y en la [autoridad](../../../../tests/duel-session.test.ts). La campaña guarda ahora el registro completo y el tiro rechazado. `node scripts/online/shots.mjs 60` busca tiros que no terminan.

**Evidencias.** [Tiros, búsqueda y trazas](data/ball-on-the-wood.json), [comparación de las regresiones](data/campaigns/regression.txt) y [registros de las campañas](data/campaigns/).

## Decisiones revisadas

- **Un proceso en lugar de dos.** La plataforma ejecuta un contenedor por web. El servicio publica también los archivos del juego. El modo de dos procesos sigue disponible con `start`.
- **Node 22 en ejecución.** Es la versión que usa la plataforma. El build se hace con Node 24 o 22 y el resultado no contiene binarios nativos. Las pruebas del servicio se ejecutan en CI con Node 22.
- **Sin cuentas del club.** La plataforma no envía la identidad a las webs publicadas. No se ha inventado un contrato. El verificador de afirmaciones firmadas sigue implementado y probado con claves de ensayo.
- **La CSP no se ha tocado.** El juego se adapta a la política real.

## Qué no se ha podido auditar

El servidor real, su configuración activa de Nginx y Cloudflare, la Raspberry Pi y las reglas de cortafuegos. Las conclusiones sobre la plataforma proceden de su código en la rama principal y de su documentación.
