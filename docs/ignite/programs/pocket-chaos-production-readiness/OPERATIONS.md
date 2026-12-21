# Operación y diagnóstico

El proceso escribe JSON agregado en salida estándar cada diez segundos y al salir. Consultarlo mediante el supervisor. Evitar la captura de cabeceras, cuerpos, credenciales y URLs con invitaciones. Las métricas cuentan conexiones, jugadores, salas, cola, emparejamientos, inicios, commits, rechazos, recuperaciones, tráfico de aplicación, procesos de cálculo, CPU, RSS, intervalo y trabajo del reloj de mantenimiento. El tiempo de ida y vuelta que ve el jugador se mide en el cliente.

## Comprobar el servicio

En la red interna del servicio, con las variables de la [guía](DEPLOYMENT.md) en el entorno, el siguiente comando consulta únicamente las dos sondas. El Host debe coincidir incluso en loopback.

```sh
node --input-type=module -e "import {get} from 'node:http';for(const path of ['/online/healthz','/online/readyz'])get({host:'127.0.0.1',port:process.env.IGNITE_PORT||4286,path,headers:{Host:new URL(process.env.IGNITE_ORIGIN).host}},r=>{console.log(path,r.statusCode);r.resume()})"
```

En la web del juego, comprobar en el navegador la ruta relativa `./online/status`. Debe devolver JSON, ready en true y versiones compatibles. La conexión posterior a sync debe cambiar a WebSocket seguro. La ruta de HTTP por sí sola no prueba el Upgrade.

| Síntoma | Comprobación y respuesta |
| --- | --- |
| Web disponible y Online caído | Revisar proceso, puerto interno, ambas sondas y prefijo del proxy. CPU y local siguen disponibles |
| 404 o HTML en status | Excluir online/ del fallback y del service worker. Verificar barra final y Host reenviado |
| Status correcto y WSS cerrado | Comprobar TLS confiable, Origin, Host, Upgrade, X-Forwarded-Proto y CSP. Revisar cupo y timeout de pasarela |
| Invitado disponible y cuenta ausente | Verificar configuración completa del emisor. Ante rechazo comprobar reloj, audiencia, firma nueva por intento y coincidencia de sujeto. No registrar la cabecera |
| Proceso vivo y readiness 503 | Distinguir drenaje de degradación. Examinar fallos de worker, disponibilidad de dos workers, volumen, bloqueo de escritor y escrituras. Reintento de worker en reposo cada diez segundos |
| No arranca o rechaza los datos | Comprobar permisos, espacio, versión, migración y correspondencia de la clave. Parar ante error de integridad, conservar datos y restaurar una copia verificada |
| Incompatibilidad de versiones | Comprobar release.json, revalidación de HTML y sw.js y pestañas antiguas. Volver a abrir. No borrar todos los datos del sitio |
| Cola o capacidad agotada | Revisar sesiones, salas ocupadas, expiración, RSS y tráfico. Esperar a que terminen las partidas. No aumentar cupos como remedio |
| Red perdida | Conservar la pestaña para reconexión automática. La recuperación manual requiere el mismo almacenamiento de sesión |

## Drenaje y parada

Con supervisor Unix, enviar SIGUSR2 al proceso identificado. Con un supervisor Node por IPC se admite el mensaje drain. Comprobar readyz en 503, healthz en 200 y esperar que no queden salas activas. La cola se cancela y quedan bloqueadas nuevas partidas y revanchas. Mantener el enrutamiento de recuperaciones mientras duren las partidas. Usar SIGTERM al terminar, o Ctrl+C en consola local. En Windows usar IPC si hace falta drenaje antes de parar. Comprobar liberación del proceso antes de copiar o migrar. Un corte imprevisto puede perder la reproducción en curso. Se recupera la última revisión confirmada. Si la indisponibilidad agota los plazos, se anula la partida sin derrota automática.

Para desarrollar en este repositorio con Node 24 se puede usar `pnpm multiplayer:local`. Sirve cliente y servicio de desarrollo juntos en loopback. Su clave y datos son desechables. `pnpm multiplayer:status` es un diagnóstico de desarrollo. La entrega se comprueba por las sondas anteriores.
