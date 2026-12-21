# Límites conocidos

## En The Dev Hub

- **Online no funcionará** hasta añadir las [dos líneas de Nginx](PLATFORM.md#cambio-imprescindible-en-nginx).
- **Solo invitados.** Sin cuentas no hay Elo ni clasificación con nuevas entradas.
- **El progreso no se guarda** al cerrar la pestaña y la PWA no se instala, por el `sandbox` de la plataforma. Con la página abierta, CPU y local funcionan sin conexión. Desplegado en un origen propio, el juego conserva ambas cosas.
- **Al actualizar hay un corte** mientras se construye y arranca el contenedor.

## Del servicio

- Dos salas y doce conexiones a la vez. Una sola instancia, sin réplicas.
- Se conservan las partidas empezadas. Las salas sin empezar, la cola y el fotograma exacto de una animación no sobreviven a un reinicio.
- Un jugador que pierde la credencial de su pestaña no puede volver a esa partida.
- El límite de turno es igual para todas las salas.
- Las copias automáticas están en el mismo disco que los datos.

## Sin comprobar

Dos ordenadores en redes distintas, la Raspberry Pi, Cloudflare, el Nginx real, Safari, móviles físicos y macOS. El motor WebKit automatizado no equivale a Safari. Tampoco hay revisión humana de audio, aspecto, lectores de pantalla ni tratamiento de datos.

## Del motor

No se ha establecido la causa del pico histórico de 55,5 ms en el laboratorio urbano. TAA completo, GI dinámica, HLOD, KTX2 y WebGPU conservan su [situación anterior](../../ROADMAP.md).
