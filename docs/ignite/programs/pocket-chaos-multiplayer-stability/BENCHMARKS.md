# Mediciones de Pocket Chaos

Referencia en [BASELINE](BASELINE.md). No comparar la tasa de pantalla con la de eventos. `node scripts/multiplayer-campaign.mjs 0 1` utiliza dos clientes sintéticos y un servidor Node en un proceso separado. Ocho partidas Chaos de doce tiros con una reconexión en cada una. Retardo de aplicación bidireccional, con sondeo de mensajes cada 5 ms, sin descarte TCP. La última fila añade retraso aleatorio de hasta 18 ms por sentido y un coste proporcional al tamaño de cada mensaje recibido. No reproduce una cola TCP compartida. Cada colocación y tiro se compara por igualdad de ambos estados oficiales. Muestras pequeñas. Todos los tiempos en ms. La confirmación termina al recibir el estado en los dos procesos lógicos de cliente, antes de renderizar.

| RTT objetivo | RTT P50 | RTT máx | Confirmación P50 | Confirmación máx |
| --- | ---: | ---: | ---: | ---: |
| 0 | 32 | 46 | 63 | 125 |
| 25 | 47 | 62 | 79 | 127 |
| 50 | 79 | 94 | 95 | 141 |
| 100 | 126 | 141 | 155 | 189 |
| 150 | 173 | 202 | 189 | 220 |
| 200 | 234 | 251 | 238 | 267 |
| 300 | 341 | 348 | 347 | 374 |
| 100 + jitter y 64 kB/s | 137 | 154 | 216 | 299 |

La primera ejecución leía la hora antes de esperar el pong. Se descartó la serie y se repitió. Las mediciones de demora corregidas incluyen la carga de la campaña de resistencia paralela. No usar estos tiempos para comparar optimizaciones de CPU.

[Datos brutos](data/network.json). Chromium 160.0.8195.19 desde LAN y Chrome 159.0.8154.58 desde Online, ambos en loopback. Dos procesos de navegador por prueba, 1280 × 720, Low y Medium. Desde la acción de Playwright hasta observar reproducción en las dos páginas, incluido coste de automatización.

- Chromium, bola 9, ms por tiro. 250, 70, 238, 60, 49, 43, 48, 48, 48, 47, 41, 48.
- Chrome, bola 8, ms por tiro. 236, 364, 91, 62, 53, 57, 61, 66, 55, 56, 62, 47.

No hay confirmación de rendimiento en dos equipos o Internet.

## Resistencia del programa B

[Datos de la PWA](data/pocket-endurance-900.json) con Chrome, 1280 × 720 y la caché activa tras recargar en offline. `node scripts/pocket-endurance.mjs 900` alternó bola 8 y 9 en Chaos saltando la reproducción. Sin errores registrados, un canvas WebGL en cada muestra. Hot-seat completó 82 duelos en 904,447 s sin decisiones CPU. Contra IA fueron 263 en 901,508 s con 1578 decisiones. Los máximos de heap JS muestreado fueron 85 934 327 y 87 647 792 bytes.

[Datos del servidor](data/duel-3600.json) con `node scripts/multiplayer-campaign.mjs 3600 2`. Cuatro clientes sintéticos en un proceso, dos salas y un servidor independiente. 126 partidas a 906 s, 252 a 1800 s y 494 a 3605,924 s. Cada una acabó con 12 tiros y una reconexión. 108 167 ticks ejecutados, 10 descartados. Máximo de trabajo por tick de 5,761 ms, máximo de intervalo de 101,519 ms. La ventana final de 4096 muestras tuvo P99 de 61,038 ms entre ticks. RSS del servidor máximo muestreado de 253 931 520 bytes, final de 245 415 936. Transmitió 101 801 968 bytes y recibió 1 993 742, sin incluir cabeceras. Terminó sin jugadores ni salas.

Estas campañas se iniciaron durante el desarrollo de B, antes de e22bc01, y coincidieron parcialmente entre sí y con pruebas funcionales. Se conservan para comprobar estabilidad. En el JSON de una hora el campo measured de los pings tiene el error de orden de evaluación descrito arriba y se excluye del análisis. La serie de ocho partidas usa el instrumento corregido.
