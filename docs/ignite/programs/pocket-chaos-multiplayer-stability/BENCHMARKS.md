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

## Red después de B

En [control](data/pc-net-a.json) y [candidato](data/duel-45-delta.json) se completaron seis partidas legales Chaos con cuatro clientes, dos salas y seis reconexiones en aproximadamente 46 s. Salida de aplicación de 1 242 684 a 707 883 bytes. El número de mensajes fue distinto (556 y 544). Las semillas son aleatorias. El [ensayo mixto](data/duel-16-mixed.json) comparó dos partidas completas con un cliente por codificación. Verificación tras cada cambio y en la recuperación.

### Movimiento de Nexus

Controles con 30 Hz, réplicas a 20 Hz, grupos de 32, entrada sinusoidal y conexión local. Cada tamaño mantuvo su carga 6 s en [referencia](data/pc-load-a.json) y [candidato](data/pc-load-b.json) en un solo proceso. P99 del trabajo del servidor a 32 clientes 10,85 → 7,09 ms, a 128 clientes 35,33 → 22,16 ms y a 256 clientes 33,16 → 31,25 ms. La muestra final de 256 conservó un tick superior al presupuesto. Las comparaciones cortas no miden capacidad sostenida.

En el [ensayo separado](data/pc-split.json) se usó `node scripts/ignite-load.mjs .ignite/pc-split.json 5 2,4,8,16,32,64,128,256 30 --isolated`. Un servidor Node independiente y un proceso de clientes sintéticos sin solver. Series del profiler desde el arranque, incluido el segundo de calentamiento. Intervalos, cola y CPU en el JSON. RSS y consumo de proceso del servidor solo en server. Tráfico de salida por cliente calculado sobre la ventana activa, sin cabeceras.

| Clientes | Trabajo P50 / P95 / P99 / máximo en ms | >33,33 ms | P99 intervalo ms | Bytes/s por cliente | RSS servidor / clientes MiB |
| ---: | --- | ---: | ---: | ---: | --- |
| 2 | 0,25 / 0,72 / 0,90 / 1,02 | 0 | 48,95 | 5948 | 52 / 51 |
| 4 | 0,31 / 1,05 / 1,57 / 1,71 | 0 | 61,12 | 10622 | 57 / 53 |
| 8 | 0,50 / 1,89 / 2,88 / 2,89 | 0 | 47,53 | 20555 | 59 / 53 |
| 16 | 0,74 / 3,00 / 4,05 / 4,35 | 0 | 48,76 | 40055 | 61 / 53 |
| 32 | 1,36 / 6,00 / 7,11 / 7,14 | 0 | 60,97 | 80211 | 62 / 57 |
| 64 | 2,61 / 12,67 / 14,08 / 16,04 | 0 | 48,16 | 80440 | 64 / 58 |
| 128 | 5,77 / 20,95 / 27,87 / 32,99 | 0 | 56,44 | 80622 | 72 / 63 |
| 256 | 8,51 / 23,98 / 39,52 / 40,78 | 9 | 56,48 | 80606 | 90 / 66 |

La [ráfaga de 256](data/pc-burst.json) con las opciones `6 256 30 --isolated --burst` conectó y completó 182 ticks sin descartes. Trabajo P99 44,46 ms y nueve por encima del presupuesto. No se reprodujo ECONNREFUSED. No se conoce su causa anterior. Fijar el backlog no aumenta la capacidad autorizada. El coste de serialización por envío fue pequeño en el escalonado de 256 (P99 de 0,045 ms). No se aislaron el sistema operativo ni el coste de cada envío de socket. A 128 no se observó ningún exceso de trabajo durante el ensayo corto. La irregularidad entre ticks persiste a todos los tamaños. Mantener el límite de la alpha privada y evitar promesas de capacidad.

### Dos navegadores y un host en el mismo PC

[Chrome Online](data/chrome-online.json) y [Chromium LAN](data/chromium-lan.json) en loopback con dos procesos de navegador a 1280 × 720, Low y Medium. Ambos duelos de 12 tiros recibieron 46 deltas entre los dos clientes. El muestreo de requestAnimationFrame cubrió los tres primeros tiros antes de la primera recarga en juego. Chrome promedió aproximadamente 140 y 139 callbacks/s, Chromium 139 y 137. RSS final muestreado del servidor de 96 y 105 MiB, respectivamente. El heap de JS de cada cliente excluye GPU y otras partes del navegador. Los tiempos de clic incluyen Playwright y la espera hasta el control de reproducción en los dos procesos. Sin contrafactual idéntico con host externo, temperatura ni uso total de GPU.
