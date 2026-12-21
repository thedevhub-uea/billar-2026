# Capacidades necesarias

Qué necesita el juego y qué se ha podido confirmar. «Confirmado en el código» significa leído y ejecutado en el [ensayo aislado](PLATFORM.md#ensayo-en-un-servidor-aislado), no en el servidor real.

| Capacidad | Estado | Quién la cierra |
| --- | --- | --- |
| Clonar una rama del club y ejecutar un contenedor de Node | Confirmado en el código | — |
| Reinicio automático, volumen persistente, variables y secretos en el panel | Confirmado en el código | — |
| Node con `node:sqlite` | Confirmado con la imagen `node:22-slim` | — |
| 256 MB y 0,5 CPU suficientes | Confirmado en x86-64 con esos límites. Sin medir en Raspberry Pi | Administrador del servidor |
| Reenvío de WebSocket en Nginx | **Falta.** Dos líneas de configuración | Administrador del servidor |
| WebSocket activado en Cloudflare | Sin comprobar | Administrador de Cloudflare |
| Identidad del club para las webs publicadas | **No existe** en la plataforma | Junta y equipo de la plataforma |
| Copias fuera del servidor | Sin procedimiento propio del club para esta web | Administrador del servidor |
