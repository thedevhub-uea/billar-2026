# Mediciones de preparación

## Ensayo reproducible

Equipo de desarrollo con Windows 11 10.0.26340, i7-10700K, RTX 3060 Ti y 32 GB. Node 24.14.0, pnpm 10.0.0. Se conserva la [referencia](BASELINE.md) dd2a0c1. En las comparaciones de red, repetir con la misma mezcla de un receptor de deltas y un receptor completo. Los clientes sintéticos generan entradas de juego y acusan la reproducción sin dibujar. El servidor resuelve a 480 Hz. El reloj de mantenimiento usa 30 Hz. No confundir estos relojes con la frecuencia de presentación.

```sh
pnpm install --frozen-lockfile
pnpm build:release
node scripts/online/admission.mjs
node scripts/multiplayer-campaign.mjs 0 1 mixed club
node scripts/multiplayer-campaign.mjs 3600 2 mixed club
node scripts/online/report.mjs .ignite/service-v2-0-mixed.json .ignite/service-v2-3600-mixed.json
```

Para el perfil de referencia, usar `pnpm build:multiplayer` y `node scripts/multiplayer-campaign.mjs 0 1 mixed` en dd2a0c1. Genera .ignite/duel-0-mixed.json. Los archivos de esta carpeta permiten repetir el cálculo sin esperar otra hora. Cada fila representa una partida completa Chaos de 12 tiros con reconexión. Se alternan bola 8 y bola 9. Los tiempos se miden en el proceso cliente. La columna de confirmación termina cuando ambos clientes han recibido el estado. No mide la reproducción visual. El TCP de prueba usa loopback interno. El ensayo HTTPS/WSS con [navegadores](data/acceptance.json) es independiente.

## Red y serialización

| Serie de 8 partidas | Resoluciones con delta / completas, B | Ahorro | Envío / recepción total, B | RSS máximo servidor, MiB | P99 intervalo / trabajo, ms | Ticks omitidos |
| --- | --- | --- | --- | --- | --- | --- |
| [Referencia](data/network-base.json) | 376541 / 692449 | 45,62 % | 1278787 / 32321 | 121,9 | 38,213 / 0,043 | 0 |
| [Primer servicio](data/club-0-mixed.json) | 398546 / 701908 | 43,22 % | 1324096 / 34177 | 125,6 | 49,409 / 0,065 | 2 |
| [Protocolo 2 optimizado](data/service-v2-0-mixed.json) | 295437 / 680879 | 56,61 % | 1200191 / 34095 | 149,3 | 47,147 / 0,052 | 0 |

La comparación controlada de codificadores se hace sobre las **mismas revisiones** de la última fila. La codificación previa ocuparía 375013 bytes. La actual usa un 21,22 % menos. El 56,61 % corresponde a la comparación con una instantánea completa del mensaje de resolución, incluyendo colocaciones. En cada acción se exige igualdad profunda entre el estado reconstruido y el recibido completo. Los bytes totales son payloads de aplicación en los dos sentidos, sin cabeceras TCP ni TLS. No se aplica el porcentaje al tráfico total. Entre series cambian semillas, actividad del equipo y coste de autenticación y almacenamiento. Empeoraron el RSS observado y el P99 del intervalo respecto a la referencia. El máximo de trabajo de mantenimiento pasó de 0,273 a 0,449 ms en estas muestras.

| RTT objetivo, ms | RTT observado P50 / máximo, ms | Ambos clientes P50 / máximo, ms |
| --- | --- | --- |
| 0 | 18 / 33 | 51 / 136 |
| 25 | 48 / 50 | 76 / 88 |
| 50 | 83 / 89 | 94 / 168 |
| 100 | 117 / 133 | 149 / 153 |
| 150 | 183 / 187 | 201 / 250 |
| 200 | 217 / 234 | 252 / 299 |
| 300 | 317 / 330 | 349 / 371 |
| 100 con variación y límite simulado | 148 / 150 | 234 / 283 |

Doce observaciones por fila. Temporizadores en cada dirección y espera de lectura por sondeo. La última añade hasta 18 ms aleatorios por espera y tamaño recibido dividido por 64 bytes/ms como coste de entrega. Es una aproximación de aplicación, sin emular pérdidas TCP ni una WAN. La serie finalizó en 107,851 s con ocho reconexiones y sin discrepancias. Medianas por rango más próximo.

## Admisión, fallo y corrección

[El ensayo de admisión](data/admission.json) realizó ocho ráfagas de 2, 4, 8, 16, 32, 64, 128 y 256 intentos. Entraron 2, 4, 8 y después 12 en cada ráfaga. En la última se rechazaron 244. Se registró un intervalo máximo de 136,52 ms y un tick omitido. Son conexiones con identidad y sin tiros. El límite de dos salas se comprueba por separado con cuatro jugadores sintéticos y dos workers.

La [primera ejecución interrumpida](data/club-first-stop.json) alcanzó 76 partidas muestreadas antes de perder una respuesta. Un saque con 832 eventos requería 66092 bytes. El mismo caso con agrupación de contactos visuales repetitivos pasó a 207 eventos y 16183 bytes, con 7084 ms de trayectoria y el mismo estado oficial. Se preservan embocaduras y fin de tiro. El [caso determinista](../../../../tests/duel-session.test.ts) cubre otro saque de 1061 eventos. Se conservan las muestras del fallo fuera del recuento de resistencia superada.

## Cobertura y pruebas de juego

La cobertura V8 de Vitest en 36b6c59 es del 39,62 % de sentencias (5400/13628) y del 40,10 % de líneas (4837/12060). La [base](BASELINE.md) midió 39,92 % y 40,39 %. Variación de −0,30 y −0,29 puntos porcentuales. Las 292 pruebas frente a las 290 iniciales no compensan esa reducción. Separar las 18 pruebas Node de servicio y artefactos, 8 del servidor anterior y la cobertura de recorridos de navegador. Repetir con `pnpm coverage`, `pnpm multiplayer:test` y `pnpm release:check`.

[Resistencia sin servicio](data/pocket-endurance-90.json), 90 s por modalidad en Chrome. Ocho partidas locales y 96 tiros, ninguna decisión de CPU y máximo muestreado de 67097257 bytes de heap. En 23 duelos contra CPU hubo 138 tiros humanos y 138 decisiones de CPU, con máximo muestreado de 82351001 bytes. Cero WebSockets. Las dos series usan automatización y omisión de animaciones. No equivalen a una hora de render continuo.

