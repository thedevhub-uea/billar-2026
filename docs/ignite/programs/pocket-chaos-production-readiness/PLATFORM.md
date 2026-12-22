# Integración con The Dev Hub

Publicación prevista en `https://thedevhub.santiagof.dev/proyectos/2026-2027/billar/web/`. Este documento recoge lo comprobado en el código y la configuración reales de la plataforma. No incluye direcciones internas, rutas del servidor ni credenciales.

## Qué ofrece la plataforma

| Capacidad | Situación comprobada | Consecuencia para el juego |
| --- | --- | --- |
| Web dinámica de Node | Clona una rama de un repositorio público del club, genera su propio Dockerfile sobre `node:22-slim` y ejecuta el comando de arranque del panel | Se publica el resultado ya compilado. La plataforma no ejecuta ningún build |
| Contenedor | Solo lectura, sin privilegios, 256 MB, 0,5 CPU y 128 procesos. Reinicio automático. Volumen propio en `/data` | Un único proceso sirve la web y las partidas y guarda sus datos en `/data/online` |
| Cambios de versión | Sustituye el contenedor sin aviso previo (SIGKILL) | Cada revisión queda guardada antes de confirmarse. Los jugadores vuelven solos |
| Cabeceras | CSP con `sandbox` sin `allow-same-origin`, impuesta por Nginx y Django | Origen opaco: sin almacenamiento, sin service worker y con `Origin: null` |
| WebSocket | La ruta interna de Nginx no reenvía `Upgrade` | **Falta un cambio de dos líneas en el servidor** |
| Cuenta del club | Las cookies de sesión nunca llegan a la web publicada | Solo se puede jugar como invitado |
| Sonda HTTP | No existe. El panel solo sabe si el proceso está vivo | El proceso se recupera solo y mantiene la web publicada aunque falle la parte online |

El backend y el frontend de la plataforma **no necesitan cambios de código**. No se ha abierto ningún PR en ellos.

## Cambio imprescindible en Nginx

Dentro de la `location` interna que reenvía a las webs dinámicas, junto a `proxy_http_version 1.1;`:

```nginx
proxy_set_header Upgrade $http_upgrade;
proxy_set_header Connection $connection_upgrade;
```

La variable `$connection_upgrade` ya está definida en la configuración documentada, donde la usa el frontend. No se retira ninguna protección: Django sigue autorizando cada petición antes de que Nginx abra la conexión, y se conservan la CSP, el filtro de cookies y el puerto en loopback. El cambio también permite WebSocket en las demás webs dinámicas.

Se probó con Nginx y Django reales en un servidor aislado. Antes del cambio la conexión recibe 404. Después funciona, y un origen ajeno se rechaza.

En Cloudflare debe estar activa la opción **Network → WebSockets**. No se ha podido comprobar desde aquí.

## Cómo se adapta el juego

- **Workers.** Un origen opaco no puede crear workers por URL en ningún motor. El build añade una copia autocontenida de cada worker como módulo y el cliente la carga mediante `data:`, que la CSP de la plataforma ya permite. Fuera del sandbox se usan los workers normales.
- **Recuperación tras recargar.** Sin `sessionStorage`, Firefox y WebKit conservan el estado de la entrada del historial y Chromium el nombre de la pestaña. Solo se guardan credenciales temporales de esa pestaña.
- **Estado del servicio.** WebKit no puede hacer `fetch` desde el sandbox. El cliente consulta entonces el estado por el propio WebSocket.
- **Confirmaciones.** `confirm()` no funciona en el sandbox. Las preguntas son diálogos de la página.
- **Enlaces de invitación.** Si el portapapeles está bloqueado se selecciona el texto para copiarlo a mano.

## Lo que el sandbox impide

- **Progreso y ajustes.** No se conservan al cerrar la pestaña. Tampoco las partidas de CPU, local y progresión guardadas.
- **PWA.** No se instala y no abre sin red. Con la página ya cargada, CPU y local siguen funcionando sin conexión.

La alternativa sería un subdominio propio para el juego, sin `sandbox`. El mismo artefacto lo admite sin cambios. Es una decisión del club.

## Ensayo en un servidor aislado

Se montó un servidor desechable con el código real de la plataforma, su base de datos, Nginx con el bloque documentado y Docker. El alta, la configuración, la sincronización, la construcción y las acciones pasaron por la API del panel con sus permisos activos. Resultados en [rehearsal.json](data/rehearsal.json).

| Diferencia con el servidor real | Efecto |
| --- | --- |
| Procesador x86-64 de escritorio en lugar de Raspberry Pi (arm64) | Los tiempos no son trasladables. El artefacto no contiene binarios nativos |
| Certificado y autoridad de prueba en `localhost` | No prueba Let's Encrypt ni Cloudflare |
| Repositorio Git local servido por HTTPS en lugar de GitHub | Misma orden `git clone`, distinta red |
| Sin Cloudflare, frontend de Astro ni reglas de cortafuegos | Quedan por comprobar en el servidor real |
| `IGNITE_ENV=test` | El modo `production` rechaza `localhost`. Es la única diferencia de ese modo |

El entorno de ensayo contiene código privado de la plataforma, por lo que no se publica en este repositorio.
