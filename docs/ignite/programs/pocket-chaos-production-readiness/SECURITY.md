# Seguridad del servicio de partidas

La prueba local cubre controles defensivos. Falta validar en la infraestructura de destino los límites de la pasarela, el aislamiento de origen, la emisión de identidad, la custodia de secretos, la restauración y la capacidad. Mantener el acceso público cerrado. Referencia técnica de controles de transporte y mensajes en [OWASP WebSocket Security](https://cheatsheetseries.owasp.org/cheatsheets/WebSocket_Security_Cheat_Sheet.html).

| Frontera y activo | Control comprobable | Riesgo residual |
| --- | --- | --- |
| Navegador → pasarela | HTTPS y WSS sin excepción TLS en la prueba, mismo origen, política de recursos con scripts y estilos propios, sin URL de servidor configurable | El resto de código del mismo origen debe ser de confianza. Aislar el origen si hay contenido ajeno |
| Pasarela → servicio | Escucha en loopback, Host y Origin exactos, ruta y proto validados. Se requiere señal HTTPS del proxy. El emisor firma cada sesión de cuenta y cada recuperación | El proxy debe borrar cabeceras internas entrantes y aplicar límites de conexión y origen antes del Upgrade. Loopback no autentica procesos locales |
| Sesión → identidad | 32 bytes aleatorios, digest en base, nonce único, rotación, expiración, cierre y una conexión activa. Alias de invitado con prefijo distinto de las cuentas | El ticket de invitado es al portador. El cierre global de una cuenta externa no interrumpe por sí mismo un socket ya autorizado |
| Identidad → recursos | Recuperación exige identidad, sala y ticket. Historial y perfil derivados de la sesión. Invitación de un solo uso, renovada al recuperar la sala. Solo salas públicas enumerables | Filtración voluntaria del código antes de usarlo, abuso de alias y colusión |
| Cliente → worker | Zod cerrado, versión, secuencia, revisión, plaza, fase, turno, geometría, potencia 0,03–1, ángulo finito entre −π y π y efecto en disco unitario. Inicio y revancha requieren dos confirmaciones | Las entradas válidas costosas se controlan por cupo, tiempo y backpressure |
| Worker → persistencia | Dos workers, 128 MiB de old generation por worker, timeout 10 s, sin cola de simulaciones no acotada. Solo el servidor actualiza resultados, Elo y estadísticas | El límite de heap del worker no limita toda la memoria nativa del proceso |
| Volumen → servicio | Esquema versionado, clave vinculada desde esquema 2, checkpoint con HMAC-SHA-256, quick_check, claves foráneas, transacción única y rechazo de almacenamiento incorrecto | El historial completo requiere integridad del volumen y sus copias. Un administrador de datos malicioso queda fuera de esta garantía |

## Límites operativos

12 sockets y 2 salas como máximo. Hasta 32 solicitudes de Upgrade por segundo al proceso, 2048 bytes por mensaje entrante, solo texto y compresión WebSocket desactivada. Hasta 20 mensajes de ráfaga y recarga de ocho por segundo. Límite de 60 inicios nuevos por minuto por instancia y 12 intentos de sala por identidad por minuto. Cola de emparejamiento acotada por conexiones y tiempo. Límite de envío de 65536 caracteres y 131072 bytes de cola. Cierre del cliente lento con recuperación mediante el último estado oficial. Orientar el rate limiting de la pasarela a un presupuesto inferior al del servicio. No usar estos límites como garantía frente a saturación distribuida.

## Hallazgos y puertas

- **High corregido.** Un saque denso cortaba ambos sockets tras confirmar el tiro. El solver conserva todos los contactos. La agrupación para reproducción superó la prueba de 1061 eventos.
- **High corregido.** Clave de almacenamiento equivocada sin salas vivas. El esquema 2 rechaza la apertura incluso sin partidas. El proceso de servicio falla si no se ha ejecutado migrate.
- **High externo.** Hasta validar emisor, aislamiento de origen, límites de proxy y autorización de despliegue no hay aprobación de exposición. Exigir revocación operativa y acceso mínimo al volumen.
- **Medium.** Elo entre cuentas reales requiere medidas de moderación ante colusión y abandono pactado. Un atacante con varios accesos puede agotar cupos. Revisar tasas, retención y respuesta del operador.
- **Low corregido.** Firefox registraba cinco infracciones al comprobar evaluación dinámica en el validador. El cliente usa jitless antes del primer esquema. El ensayo HTTPS exige cero incidencias.
- **Informational.** Gitleaks interpretó una variable vacía y el indicador de invitados de la línea siguiente como secreto. La plantilla ya no contiene esa asignación. Se registra únicamente la huella histórica de 62ead57, archivo y línea 6. Se conserva el control sobre todos los cambios posteriores.

## Dependencias y ejecución

No se añadió ninguna dependencia al lockfile en este programa. El servidor incluye ws 8.23.4 y agrupa Zod 4.6.7 y las clases matemáticas de Three 0.187.0, todas MIT. Conserva licencias en service/ y la web incluye los avisos de Three, Zod, Vite, el complemento PWA y Workbox. El informe de pnpm licenses list distingue además las herramientas de build, por ejemplo lightningcss con MPL-2.0 y caniuse-lite con CC-BY-4.0. No se transfieren sus directorios al servidor. Revisar de nuevo procedencia, licencias y parches del runtime antes de publicar. SQLite integrado en el runtime utilizado emite advertencia experimental. El gestor pnpm 10.0.0 emite DEP0169. La auditoría no cubre el sistema operativo ni el proxy.

Ejecutar `pnpm audit`, `pnpm audit --prod`, `pnpm licenses list --json`, `gitleaks git --redact --log-opts="origin/main..HEAD"` y `gitleaks dir --redact .ignite/release` con herramientas instaladas. No subir informes con rutas, credenciales ni datos de usuario. Para pruebas de validación, interrupciones y almacenamiento, usar la [matriz](TEST_MATRIX.md).
