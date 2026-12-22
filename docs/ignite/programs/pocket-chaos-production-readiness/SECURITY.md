# Seguridad

Pruebas realizadas solo en entornos locales y aislados. No se ha probado nada contra la infraestructura pública.

## Controles

| Frontera | Control | Riesgo que queda |
| --- | --- | --- |
| Internet → servicio | Django autoriza cada petición, también la de WebSocket. El puerto interno solo escucha en el servidor. Host, protocolo y origen comprobados | La saturación distribuida depende de Cloudflare |
| Dirección → plazas | 8 conexiones y 20 altas de invitado por minuto como máximo por dirección. En IPv6 cuenta el prefijo /64 | Quien controle muchas direcciones puede ocupar las 12 plazas |
| Mensaje → servidor | Esquemas cerrados, 2048 bytes, solo texto, ráfaga de 20 y 8 por segundo | — |
| Jugador → partida | El cliente envía intenciones. El servidor valida turno, fase, revisión, secuencia, posición, ángulo, potencia y efecto, y calcula el tiro | Colusión entre dos jugadores |
| Sesión | 32 bytes aleatorios, guardados como resumen SHA-256, rotación en cada recuperación y una sola conexión activa | Quien obtenga la credencial de una pestaña puede suplantarla hasta 4 horas |
| Plaza inactiva | 180 s por turno, 600 s por sala sin empezar, 90 s de reserva | — |
| Datos en disco | Firma HMAC por partida, clave ligada a la instalación, `quick_check` y transacción única | Un administrador del servidor puede leer y borrar los datos |
| Entrega | El proceso comprueba el SHA-256 de cada archivo antes de arrancar | El manifiesto no está firmado. La confianza está en GitHub |
| Contenedor | Solo lectura, sin privilegios ni capacidades, 256 MB y 128 procesos | — |

**Una pestaña y su nombre.** En Chromium, la credencial de la partida se guarda en `window.name` durante la sesión de la pestaña, porque el `sandbox` impide usar `sessionStorage`. El navegador lo borra al cambiar de sitio. Otra página de `thedevhub.santiagof.dev` abierta **en esa misma pestaña** podría leerlo. Solo da acceso a esa plaza de invitado y caduca con ella.

## Revisión de la entrega

| Comprobación | Resultado |
| --- | --- |
| Secretos en el historial del PR y en el artefacto (Gitleaks) | Ninguno |
| Vulnerabilidades conocidas en dependencias (`pnpm audit`) | Ninguna |
| Referencias internas, direcciones privadas o claves en la web | Ninguna. El build falla si aparecen |
| Dependencias de ejecución | `ws` 8.23.4, y Zod 4.6.7 y las matemáticas de Three 0.187.0 integradas. Todas MIT, con sus licencias en el artefacto |
| Origen ajeno, `Host` falso, transporte sin cifrar | Rechazados, también a través del Nginx y el Django reales |
| Mensajes malformados, gigantes, repetidos o de otro jugador | Rechazados sin afectar a las partidas, con dos mesas jugando durante una hora |

Las cinco excepciones de Gitleaks son huellas exactas de falsos positivos, cada una con su motivo en [.gitleaksignore](../../../../.gitleaksignore). Dos se añadieron en esta revisión, por el nombre de una partida guardada en la rama de otro equipo. El escáner sigue activo sobre todos los cambios.

## Hallazgos

Los defectos encontrados y corregidos están en [AUDIT](AUDIT.md#defectos-corregidos). Quedan estos puntos, que no se pueden cerrar desde el código:

- **Medio, externo.** Las cuentas y su revocación necesitan un emisor que no existe.
- **Medio, aceptado.** Con dos salas y doce conexiones, varias personas de redes distintas pueden ocupar el servicio. Es el límite elegido para el hardware. CPU y local no se ven afectados.
- **Bajo.** Node 22 marca `node:sqlite` como experimental. La versión la fija la imagen de la plataforma y el CI prueba esa misma rama.
- **Bajo.** El modo competitivo no tiene moderación. Hoy no se puede usar sin cuentas.

Falta una revisión humana de seguridad antes de abrir el servicio.
