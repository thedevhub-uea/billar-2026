# Contrato de integración

El espacio de publicación es una ruta de directorio HTTPS con barra final. En el ejemplo local se usa `/projects/games/pocket/`. Las rutas de esta tabla son relativas a esa base. El cliente no lee valores de red de parámetros ni del fragmento de URL.

| Exterior | Servicio interno | Requisito |
| --- | --- | --- |
| ./ | Sin proceso | Contenido de web/, MIME de módulos, workers, manifest y assets. Respetar subruta |
| online/status | GET /online/status | Sin caché. version 2, schema 2, sdk 0.1.0-alpha.4, ready, maintenance, draining, guests y account |
| online/sync | GET /online/sync con Upgrade | WSS, origen exacto, sin caché ni compresión de mensajes |
| Sonda interna | GET /online/healthz | 200 mientras el proceso responde |
| Sonda interna | GET /online/readyz | 200 preparado, 503 en drenaje o degradación |

El servicio escucha únicamente en loopback. La pasarela termina TLS válido y reenvía Host público con puerto si procede, Origin original, Upgrade y Connection, con X-Forwarded-Proto fijado a https. Descartar credenciales entrantes del navegador en el salto interno. Aplicar límite por origen de tráfico antes de la conexión, tiempos de cabeceras y conexión acotados, inactividad superior a los heartbeats y límite de tamaño. No usar parámetros de consulta. Véase [proxy WebSocket de nginx](https://nginx.org/en/docs/http/websocket.html).

## Contrato de cuenta

Después de verificar la sesión del club, el emisor puede agregar **exclusivamente en la petición interna** la cabecera X-Game-Identity. La pasarela retira siempre la cabecera procedente del usuario. Sin integración, no anunciar cuentas. La clave privada pertenece al emisor. El servidor solo recibe la clave pública Ed25519 en formato PEM.

- Valor compacto de dos componentes separados por punto. Primero, bytes JSON UTF-8 en base64url sin relleno. Segundo, firma Ed25519 de esos bytes originales en base64url sin relleno. Se verifica con [node:crypto](https://nodejs.org/docs/latest-v24.x/api/crypto.html).
- Esquema cerrado con iss y aud iguales a la configuración, sub opaco estable de 1 a 128 caracteres alfanuméricos ASCII, guion o guion bajo, jti aleatorio de 32 bytes en hex minúscula, iat y exp enteros Unix en milisegundos. Vigencia máxima 60 s y adelanto tolerado de 5 s. Sin correo ni nombre real.
- Una sola aceptación por jti. Afirmación nueva tras reconectar con cuenta. Sin firma válida no hay acceso competitivo ni conversión de invitado. El adaptador de pruebas emite únicamente identidades locales de ensayo.
- El validador del servidor vincula conexión, sesión y plaza. Cada recuperación rota sesión y ticket. Los clientes envían únicamente intención. El navegador no escribe jugadores, puntuación, resultados ni rating.

## Política de recursos

El ensayo exige `default-src 'self'`, `style-src 'self'`, `worker-src 'self'`, `connect-src 'self' wss://game.example.invalid`, `object-src 'none'`, `base-uri 'none'`, `form-action 'none'` y `frame-ancestors 'none'`. Reemplazar el único destino WSS por el origen autorizado exacto. Scripts, imágenes y medios heredan self. Sin eval ni estilos en línea. El cliente de juego no necesita permiso WASM adicional. Si el marco de publicación requiere incrustar el juego, revisar y autorizar únicamente el padre necesario antes de cambiar esta política.

Servir Referrer-Policy no-referrer y X-Content-Type-Options nosniff. HTML, manifest y sw.js con revalidación. Archivos con hash inmutables. Mantener el [alcance del service worker](https://developer.mozilla.org/en-US/docs/Web/API/ServiceWorkerRegistration/scope) en la subruta. Excluir online/, api/ y admin/ de fallback SPA y caché. Los fragmentos de invitación se borran de la barra y el historial de la entrada actual al cargar.

## Responsabilidades externas

El operador debe confirmar proceso permanente, supervisor, configuración y volumen persistentes, migraciones, TLS, ruta WSS y sondas. El responsable de identidad debe aprobar la confianza y los métodos de revocación. Probar antes de habilitar tráfico. El build local no realiza esas operaciones.
