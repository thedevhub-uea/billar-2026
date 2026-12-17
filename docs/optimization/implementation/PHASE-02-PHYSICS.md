# 2A y 2B · Física

View.apply ya no escribe en World. El sandbox conserva el arranque Medium a 600 Hz y cuatro iteraciones incluso en software. Perfiles visuales y F8 conservan los nueve parámetros del campo. Los controles explícitos de simulación y replay siguen disponibles. Juego 480/3. El laboratorio fija los parámetros históricos para comparaciones B/C. perturb sigue siendo un control de cambios físicos deliberados.

El Worker de módulo local usa gamePhysics sin cambiar el orden de integración. Simulating protege entradas y el último guardado. Sesión e ID descartan respuestas obsoletas. Sin Worker, fallo o timeout de 5 s se conserva la ruta síncrona. Coste adicional de 105 kB de script y un campo privado de 8 MiB. El reparto cooperativo exigiría convertir el bucle y compartir su estado mutable con el scheduler. Reversión: inyectar gamePhysics directamente en src/app.ts.

Chrome entries, una muestra por build aislada. El clic pasó de 139,7 a 3,7 ms. Se observó playback a 196,4 ms incluyendo sondeo externo, sin demostrar mejora del primer tick. Sin errores de página. Ver results/worker. Tests de sesión restaurada y perfil, 145 en total. Faltan latencias calientes, cancelación física de trabajo obsoleto y fallos inducidos en navegador.

EN · Visual profiles retain simulation parameters. A dedicated worker runs the existing solver. Click blocking fell, total response latency needs more testing.
