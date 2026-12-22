# Mediciones

Equipo de desarrollo con Windows 11 10.0.26340, i7-10700K, RTX 3060 Ti y 32 GB. Node 24.14.0. **Ninguna cifra procede de la Raspberry Pi ni de Internet.** Los clientes sintéticos juegan partidas completas sin dibujar. El solver trabaja a 480 Hz y el mantenimiento del servidor a 30 Hz.

## Red

Ocho partidas Chaos de 12 tiros, cada una con una reconexión y un RTT simulado distinto. Un cliente recibe deltas y otro el estado completo, y ambos deben coincidir en cada revisión.

| Serie | Completo, B | Codificación anterior, B | Deltas, B | Ahorro frente a completo | Frente a la anterior |
| --- | --- | --- | --- | --- | --- |
| [Referencia recibida](data/service-v2-0-mixed.json) | 680879 | 375013 | 295437 | 56,61 % | 21,22 % |
| [Candidato](data/service-candidate-0-mixed.json) | 688949 | 377639 | 295981 | 57,04 % | 21,62 % |

La codificación no ha cambiado. Las diferencias se deben a que cada serie juega con otras semillas, por lo que **no es una mejora**. Lo comparable es el ahorro dentro de cada fila.

| RTT simulado, ms | Confirmación en ambos clientes, mediana / máxima, ms |
| --- | --- |
| 0 | 48 / 80 |
| 25 | 64 / 79 |
| 50 | 95 / 129 |
| 100 | 158 / 207 |
| 150 | 190 / 221 |
| 200 | 249 / 271 |
| 300 | 346 / 402 |
| 100 con variación y límite | 222 / 283 |

| Servidor en esa serie | Referencia | Candidato |
| --- | --- | --- |
| Memoria máxima, MiB | 149,3 | 159,5 |
| P99 del trabajo por tick, ms | 0,052 | 0,069 |
| Ticks omitidos | 0 | 0 |

La memoria sube porque el solver se calienta al arrancar: cada worker resuelve cuatro tiros antes de admitir jugadores.

## Sesenta minutos

El artefacto candidato, con la misma orden que usa la plataforma. Dos mesas jugando sin pausa, cortes de conexión y un cliente hostil que envía mensajes inválidos. Al final se verifica la base de datos.

| | [Contenedor con los límites de la plataforma](data/soak-container-3600.json) | [El mismo contenedor, con el equipo saturado](data/soak-container-busy.json) | [Proceso normal](data/soak-3600.json) | [Proceso normal, con caídas forzadas](data/soak-crashes.json) |
| --- | --- | --- | --- | --- |
| Partidas y tiros | 586 y 7032 | 570 y 6840 | 606 y 7272 | 601 y 7212 |
| Divergencias, errores y mensajes legítimos rechazados | 0, 0 y 0 | 0, 0 y 0 | 0, 0 y 0 | 0, 0 y 0 |
| Cortes de conexión recuperados | 352 | 369 | 398 | 368 |
| Caídas forzadas del proceso | 0 | 0 | 0 | 3 |
| Mensajes hostiles, todos rechazados | 2378 | 2375 | 2386 | 2380 |
| Confirmación P50 / P95 / máxima, ms | 31 / 126 / 911 | 36 / 231 / 5465 | 31 / 48 / 117 | 30 / 62 / 446 |
| Memoria media por tercios de la hora, MiB | 133 → 134 → 136 | 127 → 132 → 129 | 244 → 256 → 240 | 222 → 242 → 229 |
| Memoria máxima, MiB | 164 | 178 | 299 | 307 |
| CPU media de un núcleo | 9,1 % | 11,3 % | 5,4 % | — |
| Archivos abiertos, principio y final | 34 y 34 | 34 y 34 | 259 y 257 | 259 y 253 |
| Base de datos al final, KiB | 1176 | 1156 | 972 | 960 |
| Verificación de datos al terminar | Correcta | Correcta | Correcta | Correcta |

Las cuatro usan `3a5ef64` y las cuatro pasan. Los [registros](data/campaigns/) incluyen las campañas anteriores. La primera y la tercera corrieron sin otras pruebas nuestras en marcha, salvo las comprobaciones ligeras de un commit al empezar la primera. La segunda y la cuarta corrieron a la vez y sus primeros minutos coincidieron con los navegadores, la cobertura y el ensayo.

El contenedor tiene 256 MB y 0,5 CPU. El proceso normal no tiene límite y V8 no se apresura a liberar memoria en un equipo con 32 GB. Para descartar una fuga se midió la memoria viva tras forzar la recolección durante 25 minutos: el hilo principal pasa de 12,2 MiB al minuto a 12,8 a mitad y 12,9 al final, y cada worker se queda en 6,9–7,4. [Datos](data/live-memory.json), tomados con `dc63a99`, cuyo servicio es igual salvo la corrección siguiente.

Una campaña anterior con `dc63a99` [falló](data/soak-refused-shot.json) por un tiro rechazado. Para encontrar la causa se simularon 236 640 tiros al azar con aquel código: solo uno falló, con la blanca quieta sobre la madera. Con la corrección termina, y otros 2173 tiros dan un resultado idéntico al anterior.

## La espera de 5,5 segundos

En la campaña con el equipo saturado, un tiro tardó 5465 ms en confirmarse. Se investigó por si era un defecto del servicio.

| | Equipo saturado | Sin otras pruebas |
| --- | --- | --- |
| Confirmación P50 / P95 / P99 / máxima, ms | 36 / 231 / 497 / **5465** | 31 / 126 / 316 / **911** |
| Mayor parada del proceso, ms | 2295 | 282, al arrancar |
| Esperas de más de un segundo | Al menos una | Ninguna en 7032 tiros |

El servicio registró su única parada larga a los 146 segundos de arrancar. Era el momento en que se solapaban la prueba de tres motores, la cobertura y el comienzo del ensayo. No volvió a ocurrir en los 58 minutos siguientes, ni en la repetición completa. La memoria era normal y no hubo reinicios.

**Conclusión:** la causa más probable es la falta de procesador en el equipo de pruebas, no el código. Aquella campaña no guardó la hora de cada espera, así que la relación con ese tiro concreto es una inferencia. La prueba ya la guarda. No se ha cambiado ningún límite ni criterio.

Sí es un aviso para el servidor real: con 0,5 CPU, un tiro largo agota la cuota del contenedor y otros procesos pesados en la misma máquina alargan la espera.

## Límites de la plataforma

Series cortas en contenedor con 256 MB, solo lectura y 128 procesos, en x86-64. Se tomaron con `038e078`, anterior al candidato, y sirven para comparar entre cuotas de CPU. [Datos](data/soak-container.json).

| CPU | Duración | Partidas | Memoria máxima, MiB | Confirmación P50 / P95, ms |
| --- | --- | --- | --- | --- |
| 0,5, la de la plataforma | 40 s | 6 | 154 | 46 / 249 |
| 0,5 con una caída | 53 s | 8 | 152 | 46 / 365 |
| 0,2 con una caída | 45 s | 2 | 122 | 235 / 1516 |
| 0,1 con una caída | 45 s | 0 | 108 | — |

Con 0,2 CPU se juega con esperas. Con 0,1 no dio tiempo a terminar ninguna partida. Es una aproximación a un procesador más lento, no una medida de la Raspberry Pi.

El primer tiro tras arrancar tardaba 804 ms con 0,5 CPU, 2309 ms con 0,2 y 5695 ms con 0,1 usando un worker, y hasta 8804 ms con dos. El calentamiento lo saca de las partidas. En caliente baja a unos 200 ms con 0,5 CPU.

## Entre dos navegadores

Del clic a la reproducción en ambos, en ms. Partida de 12 tiros con reconexión. [Datos](data/browsers.json).

| Chromium | Chrome | Edge | Firefox | WebKit |
| --- | --- | --- | --- | --- |
| 60 / 240 | 68 / 331 | 65 / 287 | 87 / 289 | 165 / 290 |

Mediana / máximo. En el `sandbox` de la plataforma, primer tiro entre motores distintos: 230 ms entre Chromium y Firefox y 128 ms entre Chromium y WebKit. [Datos](data/platform.json). `pnpm test:platform` usa por defecto un Chromium que dibuja por software y tarda unos 6 s en ese mismo tiro. Con el Chromium completo y GPU desaparece, así que no es una espera del juego ni del servicio.

## Admisión

[Ocho ráfagas](data/admission.json) de 2 a 256 intentos. Nunca entran más de 12 conexiones ni más de 8 desde una dirección.

## Cobertura

Vitest, sin cambios en las exclusiones.

| | Inicial `dd2a0c1` | Recibida `36b6c59` | Candidato |
| --- | --- | --- | --- |
| Sentencias | 39,92 % | 39,62 % | **40,51 %** |
| Ramas | 41,20 % | — | **41,76 %** |
| Funciones | 46,41 % | — | **46,80 %** |
| Líneas | 40,39 % | 40,10 % | **41,00 %** |

La bajada recibida no se debía a pruebas perdidas. `private-duel.ts`, `match-view.ts` y otras pantallas nuevas suman más de 1400 líneas que solo se ejecutan en un navegador, y Vitest no las ve. Las cubren las pruebas de Playwright, que no cuentan aquí. La subida viene de pruebas nuevas de sesiones, cliente de red, almacenamiento de pestaña y workers.

| Área | Sentencias |
| --- | --- |
| Motor de juego `src/engine` | 90,61 % |
| Simulación de IGNITE `src/ignite/sim` | 97,20 % |
| SDK de IGNITE `src/ignite/sdk` | 64,65 % |
| Reglas y puntuación | 92,41 % y 100 % |
| CPU `src/ai` | 81,61 % |
| Guardado `src/storage` | 87,84 % |
| Interfaz `src/ui` | 3,21 %. Se prueba en navegadores |
| Servicio online, medido aparte con `node:test` | 86,99 % de líneas |

En el servicio, `start`, `runtime` y `site` se ejecutan como proceso hijo y quedan fuera de esa cifra. `backup` solo cuenta en parte. Los cubre `serve.test.mjs`.

## Motor

Sin cambios de calidad gráfica ni en el solver. Solo cambia cuándo termina un tiro con una bola quieta sobre la madera. Los laboratorios pasan en Chromium, Firefox, WebKit y D3D11. No se ha encontrado la causa del pico histórico de 55,5 ms en el laboratorio urbano.
