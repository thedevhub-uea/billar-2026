# Contrato del servicio

Un único proceso publica el juego y las partidas online. El juego resuelve `online/` respecto de su propia dirección, así que no hay ninguna dirección de servidor que configurar ni que pedir al jugador.

| Ruta, relativa a la web | Contenido |
| --- | --- |
| `./` | Archivos del juego, solo los del manifiesto. Con hash en el nombre se guardan en caché un año. El resto se revalida |
| `online/status` | Estado en JSON, sin caché: versión de protocolo, esquema, SDK, `ready`, `maintenance`, `draining`, invitados y cuentas |
| `online/sync` | WebSocket de partidas |
| `online/healthz`, `online/readyz` | Sondas. Solo responden dentro del servidor |

## Qué debe hacer el proxy

- Terminar TLS y enviar `X-Forwarded-Proto: https`.
- Enviar `Host` público y el `Origin` original.
- **Añadir** la dirección del visitante al final de `X-Forwarded-For`. El servicio solo confía en el último valor.
- Reenviar `Upgrade` y `Connection`. Ver [PLATFORM](PLATFORM.md#cambio-imprescindible-en-nginx).
- Mantener abierta la conexión mientras haya actividad. El servicio envía una señal cada segundo, así que sirven los plazos habituales.

El servicio rechaza la conexión si falta alguna de las cuatro primeras condiciones.

## Origen

Se admiten el origen exacto de `IGNITE_ORIGIN` y `null`, que es el que envía una página con `sandbox`. Cualquier web puede producir un origen `null`, por lo que **el origen no autentica a nadie**. No se usan cookies: cada conexión presenta una credencial aleatoria que solo conoce la pestaña del jugador.

## Cuentas del club

**BLOCKED.** La plataforma retira las cookies de sesión y no comunica quién es el visitante. El servicio tiene implementado un verificador para el día en que exista un emisor, desactivado por defecto:

- Cabecera interna `X-Game-Identity`, que el proxy debe borrar de toda petición externa.
- Dos partes en base64url separadas por un punto: JSON y firma Ed25519.
- Campos cerrados `iss`, `aud`, `sub`, `jti`, `iat` y `exp`. Vigencia máxima de 60 segundos y un solo uso.
- Se activa con `IGNITE_IDENTITY_KEY`, `IGNITE_ISSUER` e `IGNITE_AUDIENCE`.

Es una propuesta, no un acuerdo con la plataforma. Solo se ha probado con claves de ensayo. Mientras no haya emisor, el Elo y la clasificación no se alimentan, porque son exclusivos de cuentas.

## Dos procesos

`node service/main.mjs start` conserva el modo anterior: solo partidas, en loopback y detrás de una pasarela propia. No es el modo de The Dev Hub.
