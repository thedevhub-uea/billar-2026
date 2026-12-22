# Avances

I · 01–07. Git local y remoto verificados, programa y límites de integración registrados. Se identificaron las dependencias de raíz, cuenta, salas y almacenamiento. Sin modificar el despliegue existente.

II–VII. Menú de tres modalidades, acceso por el mismo origen, autoridad con identidad, salas, cola, SQLite y empaquetado. Primera partida Chromium con dos procesos, cuatro reconexiones y revancha. Piloto de dos salas completado. Falta repetir con TLS y la matriz completa.

VII–VIII. pnpm test:online pasó 15 casos. pnpm test:publication en Firefox completó privada, pública y rápida competitiva, comprobó datos tras recuperar copia y abrió ambos modos sin conexión. Se corrigieron cinco avisos CSP con el modo jitless del validador. Ocho oleadas de admisión respetan 12 conexiones. Repetir en checkout limpio. Las cuentas proceden de una pasarela de ensayo.

IX. La primera campaña de resistencia perdió una resolución de 66 092 bytes tras 76 partidas muestreadas. La reproducción del mismo saque con agrupación de contactos ocupó 16 183 bytes con idéntico estado y duración. Regresión adicional de 1061 eventos. Cinco navegadores completaron el flujo privado en loopback.

VIII–X. El esquema 2 vincula la instalación a su clave. Se exige migración previa. 17 pruebas del servicio, 36 de juego y 63 de laboratorio. En el ensayo HTTPS se interrumpió el servicio durante la sala pública y volvieron ambas plazas. Se verificaron la clasificación recuperada, la navegación con teclado y la ausencia de incidencias CSP con scripts y estilos propios.

IX–X. El checkout limpio a2017d0 comprobó 48 archivos con los mismos hashes, dos navegadores, tres partidas y la recuperación tras corte y copia. Pasaron 21 casos D3D11 y 16 consumidores. Los deltas del protocolo 2 omiten estructuras sin cambios respecto de la revisión oficial anterior. Se mantiene la codificación anterior para el laboratorio.

X–XI. Pasaron 8 duelos locales y 23 contra CPU sin WebSocket. WebKit terminó la partida bajo CSP estricta al aislar la inyección de CSS de la captura de Playwright. El build incorpora 49 archivos y avisos de licencia. Gitleaks solo detectó la asignación vacía de una plantilla histórica. Se documentó la huella exacta y se volvió a escanear. Publicación operativa sujeta a integración externa.

X. El checkout b2f3182 reprodujo los hashes de los 49 archivos. Se reprodujo un rechazo del checkpoint v1 provocado por la nueva propiedad opcional de identidad. 0d0c941 conserva la forma anterior y pasaron los ocho casos previos. 36b6c59 añade la verificación de archivos extra y la cuarta partida HTTPS, con cancelación, abandono en revancha y aviso de mantenimiento.

## Auditoría y candidato de publicación

Continuación con Claude Opus 5.6 a partir de `36b6c59`. Detalle de defectos en [AUDIT](AUDIT.md).

- `fb107bf` registra íntegro el trabajo local pendiente.
- `c76e3a2` conserva la plaza si se pierde una respuesta y limita turnos, salas y sesiones inactivas.
- `04e82d2` une juego y servicio en un proceso con copias, migración y recuperación.
- `038e078` y `2c688e7` adaptan el cliente al `sandbox` de la plataforma en Chromium, Firefox y WebKit.
- `608991f` y `dc63a99` explican al operador los fallos que puede resolver y evitan que una copia fallida tumbe el proceso.
- `3a5ef64` termina el tiro cuando una bola se queda quieta sobre la madera.
- `4723df6` cubre el cliente de red del SDK.
- `26a4bd0` guarda cada entrega verificada en una rama propia, con etiqueta.

El ensayo con el código real de la plataforma recorrió primero los 20 pasos en dos tramos: el 17 falló porque la prueba esperaba recuperar una sesión posterior a la copia restaurada. Se corrigió la prueba y se documentó el comportamiento. Después pasó completo y sin interrupciones, con la entrega compilada por GitHub Actions.

Las primeras campañas de 60 minutos en contenedor se interrumpieron a los cuatro minutos: el disco del equipo de desarrollo se llenó y Docker pasó a solo lectura. No cuentan como superadas.

Con `dc63a99` pasaron todas las suites, pero una campaña de 60 minutos falló por un tiro legal rechazado. La prueba solo guardaba parte del registro, así que la causa se buscó simulando 236 640 tiros. Era una bola quieta sobre la madera. Se corrigió en `3a5ef64`, la prueba guarda ahora el registro y el tiro, y se repitió toda la validación desde cero.

En la primera campaña en contenedor de `3a5ef64` un tiro tardó 5,5 s. Coincidía con varias pruebas a la vez en el mismo equipo. Se repitió la hora completa sin ellas y el máximo bajó a 0,9 s. Los navegadores, la cobertura y la red también se midieron de nuevo sin carga, con los mismos tiempos límite.
