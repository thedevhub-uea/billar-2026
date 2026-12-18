# Pocket Chaos · Auditoría inicial

Base 8c514f41d7a3cd70276f2f7ebf4b033180670502, 18-12-2026. Árbol limpio. El PR #33 integra IGNITE y las optimizaciones sobre la vista cenital (#31) y los módulos de reglas y Worker. Las cifras históricas de la sesión no describen esta base. Paquete 0.1.0, shared 0.1.0, IGNITE 0.2.0.

| Área | Estado | Implementación e integración | Pruebas existentes | Carencia y riesgo | Aceptación |
|---|---|---|---|---|---|
| F0 | PARTIAL | shared, engine/ports, docs/06, D-13 a D-17 | ignite, engine | coste por tiro y variante sin especificar | medir solver y versionar guardado |
| A1 | PARTIAL | adapters/ignite/rack por modo | adapters/rack | esquinas, selección errónea | distribución, geometría y semilla |
| A2 | PARTIAL | rules/eight-ball conserva grupos, pausa en saque | rules/eight-ball | decisión bloqueada y 8 con falta | resolver todos los finales |
| A3 | MISSING | app usa MockRules en rombo | ninguna específica | objetivo y 9 con falta | menor viva y combinaciones |
| A4 | PARTIAL | ai/planner y worker-client, app filtra por tamaño | ai y browser/worker | rombo usa MockCpu, salida sin simular | ambas variantes y liga CPU |
| A5 | MISSING | main inicia sandbox, debug usa GameEngine | engine | falta interfaz y colocación | menú a resultado |
| A6 | MISSING | Playwright limitado al Worker | browser/worker | sin partidas reales | navegador dev y producción |
| B1 | PARTIAL | scoring/score-shot conectado al Run | scoring | falta desglose visible | casos límite y UI |
| B2 | MISSING | engine delega en MockRun | engine con dobles | objetivos, economía, recargas | tabla §3.4 y avance reproducible |
| B3 | MISSING | engine solo puntúa Run | ninguna específica | final y rachas | igualdad de oportunidades y puntos separados |
| B4 | PARTIAL | tests de fórmula | scoring | sin simulador | medir objetivos por semilla |
| G1 | MISSING | main carga sandbox High, game-view fija Low | ignite y visual-profile | coste antes de elegir | selector previo y medidas por perfil |
| Guardado | PARTIAL | storage, autosave estable, sync y schema 2 con grupos | storage | confundir modalidad o respuesta CPU tardía | migración, aviso y reanudación |
| Jefes, tienda y poderes | OUT_OF_SCOPE | propuesta docs/08 y comodines de sandbox | abilities | confundir borrador con reglas vigentes | límite explícito, preservar sandbox |

El adaptador simula a 480 Hz y publica a 120 Hz. El motor reproduce y evalúa, el bus alimenta los efectos y el guardado. Se ampliarán los puertos locales sin modificar shared. Se conserva la decisión pendiente de D-15 en la función pura y se resolverá por política de producto provisional al jugar. Se mantienen D-13, D-14, D-16 y D-17.

## Tiempo real de gamePhysics.simulate, ms por candidato

node scripts/duel-physics.mjs, Chromium 160.0.8195.19 headless, i7-10700K, Windows, SHA base. Una ejecución de calentamiento por caso, 40 muestras por fila, rango más cercano (p99 coincide con el máximo). No incluye arranque de Worker, cálculo de geometría ni Rules.

| Caso | p50 | p95 | p99 | máx |
|---|---:|---:|---:|---:|
| Saque 9 |19.6|23|24.9|24.9|
| Directa |3.8|4.1|4.2|4.2|
| Banda |8.9|9.2|9.4|9.4|
| 106 contactos |23.4|24.4|26|26|
| Dos embocadas |27.7|30|32.1|32.1|
| Pocas bolas |4.6|5.1|6|6|
| Quince |13.1|14.9|16.7|16.7|
| Extremo |45.5|47.8|50.6|50.6|
