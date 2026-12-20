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
