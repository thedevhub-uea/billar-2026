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

### Misma secuencia por las dos vías

El [ensayo mixto con latencia](data/duel-0-mixed.json) utilizó `node scripts/multiplayer-campaign.mjs 0 1 mixed`. En ocho partidas, 96 tiros y ocho reconexiones, cada revisión del primer cliente reconstruyó exactamente el estado completo del segundo. Para los mismos mensajes de resolución de un cliente, JSON UTF-8 de 681 661 bytes con estado completo frente a 369 709 con deltas, un 45,76 % menos. No incluye bienvenida, confirmaciones, recuperación ni cabeceras. En el último tramo se ejecutaron también tareas de validación y compilación. No usarlo para atribuir un cambio de latencia.

## Estabilidad gráfica y coste

### Condiciones

Chrome 159.0.8154.58 headless, ANGLE D3D11, DPR 1, presentación observada alrededor de 144 Hz, [equipo y referencias](BASELINE.md). No se controlaron frecuencias, temperatura ni procesos de fondo del sistema. Los JSON incluyen el HEAD en el momento de cada medición. La revisión de trabajo se identifica aquí porque los cambios medidos todavía no estaban confirmados. Los controles de ciudad, CPU y efectos partieron del build limpio e22bc01. Los primeros candidatos incluyen los cambios de f930b4a. Las pruebas siguientes se hicieron sobre ese commit con deltas y los cambios de partículas, resolución y shaders aún locales. Las repeticiones de FXAA y los tamaños parten de 8790b8c con la corrección del shader. No atribuir todas las cifras al último commit de documentación.

### Ciudad

Preparar con `pnpm build:nexus`. Conservar una copia del build de control de .ignite/labs en .ignite/pc-a-control. Activar IGNITE_TRACE=1, IGNITE_FIXED=1 e IGNITE_REFERENCE=1 para el control o 0 para el candidato y ejecutar `node scripts/ignite-travel.mjs chrome 60 1920 medium .ignite/recorrido` en directorios separados. Cada ejecución fija procesa 3600 cuadros a un paso de 1/60 s por cuadro con el mismo coche y cámara. Son 60 s simulados, unos 25 s de reloj por ejecución. Se alternaron las versiones en este orden sin otros benchmarks en paralelo.

| Orden y datos | P50 / P95 / P99 / máximo rAF en ms | >16,67 / >33,33 / >50 | Transiciones | Máximo asociado a cambio de celda |
| --- | --- | --- | ---: | ---: |
| [Control 1](data/city-a1.json) | 6,9 / 7 / 7,1 / 7,2 | 0 / 0 / 0 | 48 | 7,1 |
| [Candidato 1](data/city-b1.json) | 6,9 / 7 / 7,1 / 7,2 | 0 / 0 / 0 | 48 | 7,1 |
| [Candidato 2](data/city-b2.json) | 6,9 / 7 / 7,1 / 7,2 | 0 / 0 / 0 | 48 | 7,1 |
| [Control 2](data/city-a2.json) | 6,9 / 7 / 7,1 / 13,9 | 0 / 0 / 0 | 48 | 7,1 |

Los cuatro recorridos pasaron por Z −295,346, −718,248, −1142,533 y −830,054 al final de cada bloque. Las muestras del profiler y los callbacks comparten origen de tiempo. Un intervalo precede al trabajo del cuadro actual. La ventana de percentiles del profiler conserva los últimos 1024 valores, los máximos abarcan también el arranque. En el arranque se vieron picos de 305–309 ms en envío de render y 52,9–54,5 ms en física alrededor del primer segundo. La primera transición en ruta se registró después de 3,2 s. El máximo de actualización de sectores fue 2,2 y 2,5 ms en el candidato. El límite de 0,8 ms por actualización para iniciar nuevas precargas lejanas es blando. Un sector ya empezado termina. Las altas físicas próximas siguen siendo síncronas.

También se condujo durante 60 s reales por versión, con [control](data/city-a-travel.json) y [candidato](data/city-b-travel.json). 8640 cuadros, máximo 7,2 ms, hasta 106 cuerpos, 34 geometrías, 135 llamadas y cero segundos de simulación descartados en ambos. El pico histórico de 55,5 ms no reapareció. No fue posible reconstruir el GC, subida de recursos, compilación ni carga externa de aquel cuadro. No queda demostrada su causa o eliminación.

### Micropruebas

`node scripts/ignite-costs.mjs .ignite/costs.json`, tres calentamientos y doce muestras por caso. [Control](data/pc-a-cpu.json), [intermedio](data/pc-b-cpu.json) y [última repetición](data/pc-final-cpu.json). En esta última se midieron 0,171 ms desactivado y 1,739 ms activado por 100 000 llamadas al profiler, medianas. Para 1000 cajas, P50 de 3,463 → 0,327 → 3,239 ms al alternar creación individual, instancias y vuelta al método anterior. La prueba de 500 000 partículas pasó de 9,336 a 8,348 ms de mediana, con P95 de 10,305 a 8,543 ms. Se mantuvo el redondeo de Float32 y se comprobó la evolución frente al bucle anterior, con rebote y retirada. No se redujo la intensidad visual.

### Oclusión, sombreado y postprocesado

[Control de visibilidad](data/pc-gpu-a.json) y [reutilización](data/pc-gpu-b.json), `node scripts/ignite-gpu-test.mjs chrome`. Interior sintético de 640 × 360, 60 muestras tras 30 de calentamiento. Las llamadas de geometría pasaron de 256 a 64, sin contar pared ni consultas. P95 CPU sin/con consultas de 0,1/1,2 ms en control y 0,2/0,8 ms tras espaciar los retests de visibilidad estable. Distrito de 256 a 128, P95 de 0,2/0,6 ms en candidato. La oclusión permanece experimental y apagada. No hay demostración de ganancia en una ciudad dinámica.

[Control por efecto](data/effects-a.json), [intermedio](data/effects-b.json) y [repetición de FXAA](data/nexus-effects.json). `node scripts/ignite-nexus-test.mjs chrome effects .ignite/efectos` en estación fija a 1280 × 720, High. Los valores son P95 GPU de cada pase en ms, no sumables. El selector shadow apaga las sombras, indirect apaga la sonda y mirror activa el reflector. Cada caso usa 45 cuadros de calentamiento y 60 de medida. La repetición de FXAA coincidió parcialmente con pruebas funcionales de red.

| Pase | Control | Intermedio | Tras corrección de ANGLE |
| --- | ---: | ---: | ---: |
| AO | 1,85 | 0,08 | 1,82 |
| Bloom, combinación | 0,11 | 1,70 | 0,23 |
| FXAA | 1,71 | 0,15 | 1,95 |
| SSR | 0,69 | 1,48 | 1,89 |
| Niebla | 0,56 | 1,39 | 0,53 |
| Foco | 0,54 | 0,40 | 1,82 |
| Enfoque | 1,10 | 0,42 | 0,32 |
| Grano | 0,33 | 1,23 | 0,42 |
| Viñeta | 0,30 | 1,17 | 0,51 |
| Aberración | 0,34 | 0,89 | 0,66 |
| Contorno | 1,73 | 1,32 | 0,49 |

Se mantiene el coste variable de GPU. El pase SSR llegó a 1,89 ms y FXAA a 1,95 ms. Ambos son opcionales. Se conservan las 24 muestras máximas de SSR, el fundido de borde y el entorno de respaldo. Se evitó calcular Fresnel fuera de los aciertos. La advertencia X3595 de derivadas implícitas se sustituyó primero por X4000 al seleccionar LOD cero. Un único retorno de FXAA eliminó ambos avisos en la repetición D3D11. No se desactivaron los diagnósticos. No se ha aislado una mejora de PCF ni comparado MSAA con calidad perceptual equivalente.

[100 montajes y desmontajes del grafo](data/nexus-lifecycle.json) con `node scripts/ignite-nexus-test.mjs chrome lifecycle`. Ajustar solo la intensidad conservó las superficies. Desactivar los efectos dejó cero bytes de objetivos activos. En los ciclos 10 y 100 hubo cinco geometrías, cinco texturas y 26 programas. Heap JS de 15 175 436 y 15 977 300 bytes. [Siete presets y resoluciones](data/nexus-matrix.json) desde 832 × 468 hasta 3840 × 2160. Los 257 126 400 bytes de objetivos de Extreme son una estimación de formatos. [Cámaras y restauración](data/nexus-visual.json) con contexto recuperado en estación y galería en 191 y 205 ms. [Seis escenas de red](data/nexus-network.json) con dos clientes y reanudación. Estas tres últimas series preceden a la corrección final de FXAA.

### Demos y bundles

[Control](data/demos-a.json), [primera repetición](data/demos-b.json) y [última serie](data/demos-final.json) de `node scripts/ignite-frames.mjs chrome demos`. Resolución 1920 × 1080 Medium, 60 cuadros de calentamiento y 180 muestras. Percentil 95 en ms. Llamadas y triángulos del primer cuadro de control.

| Escena | CPU control → candidato | GPU control → candidato | Llamadas / triángulos |
| --- | --- | --- | --- |
| Ciudad | 1,60 → 2,60 | 3,91 → 4,04 | 141 / 20860 |
| Coche | 1,20 → 2,10 | 1,50 → 4,48 | 335 / 13528 |
| Física | 2,40 → 2,20 | 4,20 → 4,75 | 107 / 18264 |
| Obby | 1,50 → 1,60 | 4,57 → 2,51 | 156 / 4128 |
| Agua | 1,80 → 3,60 | 4,58 → 4,50 | 46 / 14816 |
| Materiales | 0,70 → 1,60 | 2,57 → 4,60 | 67 / 116576 |
| Aventura | 1,20 → 1,20 | 1,45 → 1,22 | 52 / 41050 |
| VFX | 0,80 → 0,80 | 0,85 → 1,96 | 6 / 24 |

Las variaciones desfavorables de coche, agua y materiales requieren más repeticiones. No se acepta una mejora global de render. El retraso de la importación del profiler provocó un fallo al abrir ciudad con trace en un build intermedio. El empaquetador incluyó el punto de entrada de Nexus. La prueba de resistencia falló en la espera inicial. Se aisló la exportación de Profiler y se añadió la ruta instrumentada a la prueba de conducción.

[Referencia de siete consumidores](../rendering-multiplayer-performance/evidence/sizes-final.json) y [build actual](data/sizes.json). `pnpm templates`. Bytes JS, gzip nivel 9 y Brotli calidad 6. Inicial agrupa dependencias estáticas desde la entrada. Excluye importaciones dinámicas, que pueden ser necesarias casi inmediatamente para jugar.

| Consumidor | Inicial raw / gzip / br | Total raw / gzip / br | Δ gzip total |
| --- | --- | --- | ---: |
| physics | 4908635 / 1786880 / 1527958 | 4913886 / 1789213 / 1530220 | +40 |
| obby | 4929662 / 1794061 / 1534248 | 4930559 / 1794581 / 1534728 | +45 |
| adventure | 4940240 / 1797317 / 1537432 | 4941137 / 1797833 / 1537909 | +46 |
| drive | 4913993 / 1789939 / 1530594 | 4914885 / 1790458 / 1531074 | +45 |
| city | 4941506 / 1798353 / 1538631 | 4943972 / 1799665 / 1539848 | +425 |
| first | 4893358 / 1781211 / 1521220 | 4893358 / 1781211 / 1521220 | 0 |
| visual | 554247 / 136180 / 124708 | 554247 / 136180 / 124708 | 0 |

Rapier domina los ejemplos físicos. Visual sigue sin Rapier. El reparto diferido del profiler de ciudad añade una petición solo al pedir trace y el total crece. Los ejemplos no necesitan red salvo los que la usan expresamente. KTX2/Basis, Meshopt y Draco no se añadieron. La ciudad genera sus instancias por código y los ensayos de atlas y GLB son sintéticos. No hay un corpus de producción para justificar decodificadores adicionales o cambios de CSP.

### Pocket Chaos antes y después

[Antes del PR](../rendering-multiplayer-performance/evidence/pocket-base.txt) y [antes de B](data/pocket-pre-b.txt) frente a [candidato de A](data/pocket-final.txt). Chromium 160.0.8195.19, 1280 × 720, una pasada Low y dos High con `node scripts/club-bench.mjs pc-final`. Low dio 143,82 / 144,05 / 143,79 FPS. Los dos P95 High fueron 7,1 y 7,1 ms en la base y antes de B, 7,0 y 7,1 ms en A. Heap observado en el último Low de 133,7 MB frente a 121,6 MB antes de B. No hay repetición de esta carga exacta entre B y A. La campaña offline de B y los ocho escenarios de laboratorio no son equivalentes a esta escena.

### Resistencia gráfica de A

[Quince tramos de un minuto](data/endurance-900.json) con `pnpm build:nexus` y `node scripts/ignite-endurance.mjs 900` sobre b1e5fee. Chrome 159.0.8154.58, D3D11, 1920 × 1080 y DPR 1. Cada tramo abre un documento, espera 60 ticks, conduce o recorre la cámara, muestrea recursos cada segundo y cierra la vista. Una sola escena activa a la vez. Sin otra campaña gráfica simultánea. Hubo trabajo de edición, TypeScript y pruebas unitarias durante el ensayo. Cada intervalo de animación se redondeó a la décima de ms antes de calcular percentiles por rango más próximo.

| Escena | Calidad | Minutos | Intervalos | P50 / P95 / P99 / máximo ms | >16,67 / >33,33 / >50 |
| --- | --- | ---: | ---: | --- | --- |
| Ciudad | Medium | 4 | 34 559 | 6,9 / 7 / 7,1 / 13,9 | 0 / 0 / 0 |
| Ciudad | High | 4 | 34 558 | 6,9 / 7 / 7,1 / 14 | 0 / 0 / 0 |
| Estación | Medium | 2 | 17 280 | 6,9 / 7 / 7,1 / 7,3 | 0 / 0 / 0 |
| Estación | High | 1 | 8637 | 6,9 / 7 / 7,1 / 20,9 | 1 / 0 / 0 |
| Noche | Medium | 1 | 8639 | 6,9 / 7 / 7,1 / 13,9 | 0 / 0 / 0 |
| Noche | High | 1 | 8640 | 6,9 / 7 / 7,1 / 7,2 | 0 / 0 / 0 |
| Reflejos | Medium | 1 | 8635 | 6,9 / 7 / 7,1 / 14 | 0 / 0 / 0 |
| Reflejos | High | 1 | 8632 | 6,9 / 7 / 7,1 / 20,9 | 1 / 0 / 0 |

900,087 s de muestras, 129 580 intervalos y 54 007 ticks de simulación. Cero segundos descartados y cero errores de página o streaming. En ciudad se observaron hasta 108 cuerpos, 34 geometrías y 51 453 968 bytes de heap JS. Máximos de 644 llamadas y 318 000 triángulos en reflejos Medium. Se miden intervalos de requestAnimationFrame y recursos comunicados por el renderer. No se midió memoria GPU exacta ni se mantuvo el mismo documento una hora.

### Resistencia final de las salas

[Serie mixta de 907,332 s](data/duel-900-mixed.json) iniciada en 7a62d81 con `node scripts/multiplayer-campaign.mjs 900 2 mixed`. El host ejecutó el código de 096db43. Dos salas Chaos, cuatro clientes sintéticos en un proceso y servidor en otro, sin retraso añadido. Se terminó la última pareja antes de parar. No hubo campaña gráfica simultánea. Durante los primeros minutos se editaron documentos y ejecutaron pruebas unitarias específicas. Sin extrapolar a WAN.

| Métrica | Observación |
| --- | --- |
| Partidas / tiros / reconexiones | 126 / 1512 / 126. Ninguna divergencia al comparar los estados. Cierre con cero salas y cero jugadores |
| RTT de aplicación P50 / P95 / P99 / máximo | 31 / 34 / 35 / 50 ms, incluye temporizadores de los clientes sintéticos |
| Confirmación en ambos clientes P50 / P95 / P99 / máximo | 49 / 82 / 99 / 134 ms, sin coste de reproducción |
| Trabajo de mantenimiento P50 / P95 / P99 / máximo | 0,006 / 0,013 / 0,023 / 0,388 ms. El worker físico resuelve por separado |
| Tiempo entre ticks P50 / P95 / P99 / máximo | 33,340 / 45,909 / 48,246 / 66,551 ms. 27 218 ejecutados y uno descartado |
| RSS máximo muestreado del servidor / proceso cliente | 178 700 288 / 80 617 472 bytes. Las muestras se recogen al terminar parejas de partidas |
| CPU media del servidor / proceso cliente | 0,0866 / 0,0066 segundos de CPU por segundo de reloj según process.cpuUsage |
| Bytes de aplicación de entrada / salida del host | 510 801 / 20 552 837. Unos 11 326 B/s por sala y 5663 B/s por plaza al repartir la salida entre dos salas y cuatro plazas, con conexión y reconexión |

Cada sala tenía un receptor con deltas y otro con mensajes completos. La suma de los mensajes de resolución incrementales fue de 6 112 611 bytes frente a 11 134 036 bytes al serializar los mismos con estado completo, un 45,10 % menos. Los percentiles de mantenimiento e intervalo son de la ventana final de 4096 muestras, los máximos abarcan toda la prueba. El reloj sigue siendo irregular pese al bajo coste de mantenimiento.
