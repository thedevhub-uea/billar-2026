# IGNITE · Progreso / Progress

## 2026-12-21 · [Pocket Chaos · Entrega web y servicio](programs/pocket-chaos-production-readiness/PROGRESS.md)

ES · Tres modalidades. La prueba HTTPS local incluye reinicio durante una partida y verificación de resultados. La campaña previa se conserva como historia.

EN · Three modes. Local HTTPS tests include a mid-match restart and result checks. Earlier campaigns remain historical.

### Histórico / Historical

## 2026-12-20 · [Pocket Chaos · alpha.4](programs/pocket-chaos-multiplayer-stability/PROGRESS.md)

ES · B pasó la puerta funcional del PC Windows. Se ejecutó A con recorridos de ciudad, pruebas del grafo y replicación incremental. LAN física y WAN siguen en NOT_TESTED.

EN · B passed the Windows functional gate. A covered city travel, graph lifecycle and incremental replication. Physical LAN and WAN remain NOT_TESTED.

## 2026-12-20 · [Nexus · alpha.3](programs/rendering-multiplayer-performance/PROGRESS.md)

ES · Estado parcial en las tres líneas. Mediciones locales diferenciadas de la integración histórica.

EN · All three workstreams remain partial. Local measurements are separate from historical integration.

### 18-12-2026 · Consolidación / Consolidation

ES · Una sola rama, codex/ignite-consolidation. [Mapa](integration/commit-map.csv) de 55 commits, 35 sin cambios y 20 con identidad corregida. El árbol de c5d5a0c es el de 8805503. Se mantiene la tabla de 36 fases en su estado parcial. IG-36 requiere revisión humana. Las diez revisiones locales del M1 quedan fuera.

EN · Use the [unified plan](integration/INTEGRATION_PLAN.md) and [M1 handoff](integration/M1-FOLLOW-UP.md). Preserve earlier entries as dated evidence. No version bump, release or change to the tested runtime.

Base 5580c530a6e0906f4c7fca6dab4f354a1b59bbb0 · codex/ignite-general-purpose-engine · 2026-12-16.
ES · Orden por dependencias. Cada bloque indica fases, estado, prueba, riesgo y próximo paso. Para obtener SHA y archivos exactos usa `git log --reverse --name-status origin/main..HEAD` y el asunto indicado. Fases sin entrada siguen NOT_STARTED.
EN · Dependency order. Each block gives phases, status, evidence, risk and next step. Resolve commit subjects and paths with the log above. Unlisted phases remain NOT_STARTED.

- 0 PARTIAL · 1 PARTIAL · Record IGNITE baseline and technology decisions · audit/, reports/baseline.*, research/, scripts/ignite-*.mjs. 135/135. CPU only. Tres importaciones del juego, separar efectos antes de extender / Three game imports, isolate feedback before extending. Browser and GPU comparison pending.
- 2 IMPLEMENTED · Inject Pocket Chaos feedback · 5d58f0d baseline. app/main/sandbox, ESLint, package. AST guard and TypeScript. Revalidar visuales / browser parity pending.
- 3, 4, 15, 22 PARTIAL · Add fixed-step runtime · sdk/{runtime,index,entities}, runtime.test. tsc clean, 3/3 tests. Grafos de entidades sin persistencia completa / no full graph persistence. Next physics and browser ownership.
- 5–7 PARTIAL · Integrate Rapier · physics.ts + physics-sdk.test. 6/6 Vitest, tsc. CCD, stack, sensor, snapshot, momentum, capsule, chassis. Validar superficies y mandos / validate handling in demos. Same runtime only.
- 8–9, 12, 14, 16, 19 PARTIAL · Add conservative grid flow · fields/world and fields.test. Dry front originally exhausted budget, fixed subnormal flux. 4/4 incl. 1000 steps. Next connect meshes and probes. A* grid only.
- 10–11, 13, 15, 17–18, 20–21, 23–24 PARTIAL · Build the WebGL stage · graphics, assets, timing, input, platform, webgpu. 3/3 tests (control, clips, packet bounds). Next browser exercise. WebGPU, remote service unverified.
- 25–26, 29, 31, 34 PARTIAL · Ship private ESM build · labs.html, src/labs, tests/browser/labs*, tsconfig.sdk, vite.labs. Chromium SwiftShader 9/9 including Pocket Chaos. City 719 calls, 12.50 fps in short sample. Next split optional physics, batch sectors and compare.
- 17, 26, 29 IN_PROGRESS · Batch static city meshes · graphics, labs, labs.spec. Common chunk gzip 151.50 kB, optional Rapier 1669.29 kB. Context restoration and comparison pending.
- 27–30 PARTIAL · Exercise scaling tiers · e724497 rendered 30/30 on 3 browsers, 141 city draws. Standard samples in reports/browser. Workers 3+3, Django 16. Four moderate dev advisories. Next CPU and longer D3D samples.
- 27–30 PARTIAL · Serve a local lab icon · ce2b4ec CPU hash unchanged, median 40.60 ms. D3D run had 8 console 404 failures, added local icon. Re-run without filtering errors.
- 22, 27, 31, 34 PARTIAL · Extract PhysicsScene · game.ts, labs/lab, examples, scripts, reports. 6 consumer builds without aliases incl. 15-line first scene. 07714c9 D3D11 RTX 3060 Ti 10/10. 60 warmup + 300 sampled, close to refresh cap. Next regression and SDK browser checks.
- 5, 6, 7, 9, 29, 33 PARTIAL · Integrate displaced volume · physics/water/validation. 8 mm offset exposed by test. Replaced per-frame impulse with one-step force and torque, measured 620/1000 kg draft within 5 mm. 9/9. Planar rectangular approximation only. Next resource audit.
- 2, 10, 15, 17, 24, 29–31, 33–34 PARTIAL · Restore studio targets · graphics, timing, WebGPU, table PRNG, package scripts, sdk-probe. pnpm check 160 tests, format clean. D3D 17/17 incl. native WebGPU draw and 137-particle parity. Supersedes unverified backend note. Re-run other browsers.
- 5, 6, 16, 26, 29, 33 PARTIAL · Enable kinematic sensor pairs · extended browser test caught missed checkpoints. Fixed Rapier pair flags. Direct readback differed by 2 total LSB across an HD frame. Require mean error below 0.001 and actual camera change above 1. Next rerun extended suite.
- 27–29, 34 IN_PROGRESS · Profile continuous city travel · tests/browser/labs-profile.spec.ts. tsc + ESLint clean. Short samples are refresh limited. Medir tres radios y cuatro combinaciones con cámara fija / measure three radii and four fixed camera variants.
- 26–29, 34 PARTIAL · Capture continuous travel · reports/, BENCHMARKS.md. 5825895 60/60 + 20/20, 7d5170d 5/5. City 1584.4 m in 60 s near 144 Hz on D3D11. Conteos estables, sin prueba prolongada de memoria / no memory soak. Next repeat on iGPU.
- 30–32, 34 PARTIAL · Document the local SDK · docs/ignite and src/ignite/README. Six isolated builds outside repository. Primera instalación offline falló por metadatos antiguos. Tras actualizar la caché pasaron las seis / six passed offline with refreshed store. Next report release limits.
- 33, 35 PARTIAL · Summarize verified scope · reports/FINAL_REPORT.md. 161 Vitest, 60 + 20 browser executions, 5 profiles, 3 + 3 worker. 41 docs checked. Sin certificación multiplataforma / device and endurance gaps. Next governance checks and draft review.

## Estado por fase / Phase status

ES · Cada fila enlaza por número con el historial anterior, donde figuran tareas, pruebas y resultados. Las dependencias se leen de izquierda a derecha. Las rutas cortas se resuelven desde src/ignite/sdk, docs/ignite y tests/ignite. Cambios documentales finales identificados por asunto. Consultar [informe](reports/FINAL_REPORT.md) y [criterios de reanudación](ROADMAP.md).
EN · Join the phase number to the work log for tests, outcomes and decisions. Short paths refer to SDK, documentation or tests. Commit subjects identify the closing documentation. The last column names the gap or risk to address next.

|Fase / Phase|Estado / Status|Dependencia → entrega / Input → deliverable|SHA o asunto / Subject|Siguiente paso / Next step|
|---|---|---|---|---|
|0|PARTIAL|5580c53 → audit/, baseline break|5d58f0d|Medir vista original / profile original view|
|1|PARTIAL|0 → research/, Sierra Water|5d58f0d|Comparar solvers con igual carga / matched solver trials|
|2|PARTIAL|0 → adapter, boundary check|a42ce83, f61c091|Conciliar PR 19 / reconcile bootstrap|
|3|PARTIAL|2 → runtime.ts|f218df2|Recuperación tras fallo de sistema / system failure recovery|
|4|PARTIAL|3 → entities.ts|f218df2|Persistir jerarquías / graph persistence|
|5|PARTIAL|3 → physics.ts|f75c0a2, 5825895|Contactos complejos y repetición / contacts and replay|
|6|PARTIAL|5 → Character, obby|f75c0a2, 5825895|Escaleras y mando / stairs and controller|
|7|PARTIAL|5 → Vehicle, drive|f75c0a2, 47f44a5|Curvas de frenado / braking curves|
|8|PARTIAL|4 → fields, materials|1b6a416, 47f44a5|Transferir contacto a fibras / persistent fiber response|
|9|PARTIAL|5 → Water, buoyancy|1b6a416, cec66fb|Caudal abierto y estabilidad / open flow and stability|
|10|PARTIAL|3 → graphics.ts|bf5433f, f61c091|Medir postprocesado / post effects|
|11|PARTIAL|10 → palette|bf5433f|Texturas comprimidas / compressed textures|
|12|PARTIAL|4,5 → Terrain, adventure|1b6a416, 47f44a5|Costuras y LOD / terrain seams and LOD|
|13|PARTIAL|10 → Stage.day|bf5433f|Clima / weather|
|14|PARTIAL|4,10 → Particles, vfx|1b6a416, 47f44a5|Decals persistentes / persistent decals|
|15|PARTIAL|3 → Resources, assets|f218df2, f61c091|Memoria tras decodificar / decoded allocation limits|
|16|PARTIAL|5,10 → Sectors, city|1b6a416, 7d5170d|Persistencia y colas / persistence and queues|
|17|PARTIAL|10 → timing, batch|e724497, f61c091|Saturación iGPU / iGPU saturation point|
|18|PARTIAL|10 → Animator, actors|bf5433f, 47f44a5|Esqueleto y retargeting / skeletons|
|19|PARTIAL|4 → route|1b6a416|Replanificar obstáculos / dynamic replanning|
|20|PARTIAL|3 → AudioMixer|bf5433f|Espacialización y escucha / spatial listening tests|
|21|PARTIAL|3 → Actions, lab|bf5433f, 47f44a5|Dispositivos táctiles / physical touch devices|
|22|PARTIAL|3–7 → PhysicsScene|a6d8197|Persistencia de partidas / game saves|
|23|PARTIAL|3 → Replica, InputLink|bf5433f|Autoridad y pérdidas / server and packet loss|
|24|PARTIAL|10 → webgpu.ts, sdk-probe|f61c091|Integrar Stage / Stage parity|
|25|PARTIAL|10 → HUD, debug, scripts|47f44a5|Inspector de entidades / entity inspector|
|26|PARTIAL|5–25 → src/labs|47f44a5, 5825895|Tráfico e interiores / improve traffic and interiors|
|27|PARTIAL|26 → PERFORMANCE.md, tiers|ce2b4ec, 7d5170d|Repetir en otros equipos / device matrix|
|28|PARTIAL|26 → reports/browser, cpu|ce2b4ec, 7d5170d|Repeticiones largas / longer repetitions|
|29|PARTIAL|26 → tests/ignite, tests/browser|cec66fb, 5825895|Más cobertura y regresión visual / coverage and image baselines|
|30|PARTIAL|15,23 → SECURITY.md|f61c091, 8386a75|Resolver avisos de desarrollo / review build advisories|
|31|PARTIAL|2–24 → tsconfig.sdk.json, package|47f44a5, a6d8197|Instalación aislada sin red / offline install|
|32|PARTIAL|31 → guías / guides|8386a75|Completar traducciones de detalle / extend translations|
|33|PARTIAL|29 → validation, labs-profile|cec66fb, 5825895, 7d5170d|Prueba de memoria de 30 min / 30 minute memory run|
|34|PARTIAL|31 → examples, consumers|a6d8197, 7d5170d|Sesión de uso independiente / external developer study|
|35|PARTIAL|0–34 → reports/FINAL_REPORT.md|Summarize verified scope|Revisión independiente / independent review|

- 35 PARTIAL · Record SDK, lab and audit contributions · docs/changes and RELEASE_NOTES. Local evidence in 44cffe8. Próxima acción tras el commit, protocolo de CONTRIBUTING y PR en borrador / run post-commit policy checks before draft submission.

### Integración posterior / Follow-up · 2026-12-17

- 2, 26, 29, 33 VERIFIED · 5a847da, tests/browser/labs.spec.ts. Alcance limitado al cambio de cámara, tiro y retorno / scope limited to top-down switching, shot and return. Test 3+1, coverage 176/176, boundary 59/59. Fases completas siguen PARTIAL / wider phases remain PARTIAL.
- 35 PARTIAL · Restore verified PR 30 metadata · docs/changes, RELEASE_NOTES. El validador rechazó Roles sin identificar. Autor verificado con 6960b52 y PR 30, categoría ajustada a la ya publicada / historical record corrected using Git and PR authorship. Next post-commit validation and draft.

### 17-12-2026 · Integración RTX / RTX integration

- 2, 29 · ada45b8, 488575a. #19 3846b0b incorporado en rama de ensayo. Se conservaron entradas de ambos historiales y se resolvieron app, main y feedback en adaptador. / Integrated both histories and retained application-owned feedback.
- 3, 5–7, 9, 12, 15–16, 33 · cc95293, fa31653, 416f9e8. Cola, liberación, GLB, plataforma, frenado, pendientes, costuras y agua. 73/73 en tests/ignite. / Queue, resource ownership, model validation and numerical tests.
- 10, 17, 21, 26–31, 34 · eac6336, 09135fd, f0f55b0. Medición de transferencia, seis instalaciones y control visual, renovación de contexto, tamaño de canvas y limpieza de controles. / Verified isolated installs and introduced framebuffer and handler checks.
- 0, 27–35 · [Evidencia / Evidence](integration/rtx-20261217/) y [protocolo / protocol](integration/PROTOCOL.md). La rama base histórica no describe esta combinación. / Earlier entries describe their dated source trees. For the next action use [RESUME](RESUME.md).

### 18-12-2026 · 29, 33 · Resistencia / Endurance

[Recorrido / Travel](integration/rtx-20261217/city-hour.json) · cc95293, 240 ventanas, 497820 frames, cinco ventanas por debajo de 60 FPS. [Repetición / Repeat](integration/rtx-20261217/confirm/) · 6ddcc91, ocho demos, seis vistas, 60 tiros, un minuto en ciudad y 15 cierres con memoria de Chrome en serie. IG-33 sigue PARTIAL. Repetir el recorrido largo aislado y comprobar memoria por dispositivo. / Repeat the full run in isolation and compare post-close memory across devices.

## Correspondencia de salida / Exit criteria · 17-12-2026

ES · Este índice complementa las filas originales, que conservan las dependencias, el histórico y los siguientes pasos de su fecha. La tarea enlazada contiene la evidencia actual, el riesgo y la prueba de aceptación que queda. Ninguna fase completa se certifica por una prueba aislada.
EN · Original requirements and dependencies remain above. Follow each ID for the current evidence, remaining task and acceptance test. These are complete-phase statuses, independent of narrower verified subtasks.

|Fase / Phase|Estado / Status|Hito / Milestone|Trabajo restante / Remaining work|Evidencia, dependencias y aceptación / Evidence, dependencies and acceptance|
|---|---|---|---|---|
|0|PARTIAL|0.1.x|Referencia / Baseline — Fijar A–E por SHA vs comparar la última rama / Pin A–E instead of comparing moving branches|[IG-00](roadmap/MASTER_BACKLOG.md#ig-00) · Dep. 5580c53|
|1|PARTIAL|0.4.0|Investigación / Research — Comparar diferencias finitas con volúmenes finitos / Compare finite differences and volumes|[IG-01](roadmap/MASTER_BACKLOG.md#ig-01) · Dep. 0|
|2|PARTIAL|0.1.0-alpha.2|Adaptadores / Adapters — Inyectar una vez vs importar el juego en el motor / Prefer a single injected callback over game imports|[IG-02](roadmap/MASTER_BACKLOG.md#ig-02) · Dep. 0|
|3|PARTIAL|0.1.x|Runtime / Runtime — Pausa con descarte vs restauración transaccional / Compare dropping debt with rollback|[IG-03](roadmap/MASTER_BACKLOG.md#ig-03) · Dep. 2|
|4|PARTIAL|0.3.0|Entidades / Entities — Esquema de jerarquía versionado vs comandos de reconstrucción / Versioned graphs or replay|[IG-04](roadmap/MASTER_BACKLOG.md#ig-04) · Dep. 3|
|5|PARTIAL|0.4.0|Rapier / Rigid bodies — Subpasos selectivos vs paso global menor / Selective substeps or smaller global step|[IG-05](roadmap/MASTER_BACKLOG.md#ig-05) · Dep. 3|
|6|PARTIAL|0.4.0|Personajes / Characters — Ancla local y barrido vs desplazamiento nativo / Local anchor with sweep or backend movement|[IG-06](roadmap/MASTER_BACKLOG.md#ig-06) · Dep. 5|
|7|PARTIAL|0.4.0|Vehículos / Vehicles — Calibrar curvas de neumático vs conservar rayos arcade / Tire curves or arcade rays|[IG-07](roadmap/MASTER_BACKLOG.md#ig-07) · Dep. 5|
|8|PARTIAL|0.4.0|Textiles / Cloth — Comparar PBD y XPBD y campo por tesela / Compare PBD and XPBD with tiled pressure|[IG-08](roadmap/MASTER_BACKLOG.md#ig-08) · Dep. 4|
|9|PARTIAL|0.4.0|Agua / Fluids — Balance de flujos y oleaje espectral separado vs cuenca cerrada / Flux boundary plus separate waves or closed basin|[IG-09](roadmap/MASTER_BACKLOG.md#ig-09) · Dep. 5|
|10|PARTIAL|0.2.0|Render / Rendering — Grafo con objetivos compartidos vs lista de pases. Probar sombras, SSR, SSAO, bloom, refracción y reflejo planar / Graph or pass list with shared targets|[IG-10](roadmap/MASTER_BACKLOG.md#ig-10) · Dep. 3|
|11|PARTIAL|0.2.0|Materiales / Materials — Texturas comprimidas y sondas vs lightmaps / Compressed maps and probes or lightmaps|[IG-11](roadmap/MASTER_BACKLOG.md#ig-11) · Dep. 10|
|12|PARTIAL|0.3.0|Terreno / Terrain — Bordes compartidos vs faldones. Probar HLOD, impostores y vegetación / Shared borders or skirts with vegetation tiers|[IG-12](roadmap/MASTER_BACKLOG.md#ig-12) · Dep. 4,5|
|13|PARTIAL|0.8.0|Atmósfera / Atmosphere — Interpolar clima por región vs curva global / Regional weather or global curve|[IG-13](roadmap/MASTER_BACKLOG.md#ig-13) · Dep. 10|
|14|PARTIAL|0.2.0|Efectos / Effects — Prioridad por cobertura y duración vs cupos fijos / Screen coverage and lifetime or fixed quotas|[IG-14](roadmap/MASTER_BACKLOG.md#ig-14) · Dep. 4,10|
|15|PARTIAL|0.1.x|Recursos / Assets — Inspección previa de imágenes y cuotas vs catálogo precocinado / Image inspection or prebuilt catalog|[IG-15](roadmap/MASTER_BACKLOG.md#ig-15) · Dep. 3|
|16|PARTIAL|0.3.0|Sectores / Streaming — Cola por tiempo y persistencia de diferencias vs precarga síncrona. Evaluar origen flotante / Time slicing and deltas or synchronous loading|[IG-16](roadmap/MASTER_BACKLOG.md#ig-16) · Dep. 5,10|
|17|PARTIAL|0.1.x|Coste gráfico / GPU timing — Consultas GPU y ventanas CPU vs preset manual / Timer windows or fixed preset|[IG-17](roadmap/MASTER_BACKLOG.md#ig-17) · Dep. 10|
|18|PARTIAL|0.6.0|Animación / Animation — Retargeting con pose base vs clips específicos / Reference pose or bespoke clips|[IG-18](roadmap/MASTER_BACKLOG.md#ig-18) · Dep. 10|
|19|PARTIAL|0.6.0|Navegación / Navigation — Navmesh por sector y árboles de comportamiento vs A* local / Tiled navmesh and trees or local grid|[IG-19](roadmap/MASTER_BACKLOG.md#ig-19) · Dep. 4|
|20|PARTIAL|0.6.0|Audio / Audio — Bus espacial por zona vs estéreo simple / Spatial buses or stereo|[IG-20](roadmap/MASTER_BACKLOG.md#ig-20) · Dep. 3|
|21|PARTIAL|0.1.x|Controles / Input — Mapa por dispositivo y zonas muertas vs esquema fijo / Device profiles or fixed bindings|[IG-21](roadmap/MASTER_BACKLOG.md#ig-21) · Dep. 3|
|22|PARTIAL|0.6.0|Composición / Gameplay — Componentes serializables con migración vs registro de eventos / Versioned state or event replay|[IG-22](roadmap/MASTER_BACKLOG.md#ig-22) · Dep. 3–7|
|23|PARTIAL|0.6.0|Red / Networking — Servidor con reconciliación e interpolación vs turnos / Authoritative prediction and correction or turns|[IG-23](roadmap/MASTER_BACKLOG.md#ig-23) · Dep. 3|
|24|PARTIAL|0.7.0|WebGPU / Compute — Storage buffers, culling y dibujo indirecto vs WebGL 2 y CPU / Compute and indirect draws or CPU fallback|[IG-24](roadmap/MASTER_BACKLOG.md#ig-24) · Dep. 10|
|25|PARTIAL|0.5.0|Studio / Tooling — Inspector y CLI independientes vs superposición de depuración / Separate editor and CLI or debug overlay|[IG-25](roadmap/MASTER_BACKLOG.md#ig-25) · Dep. 10|
|26|PARTIAL|0.8.0|Ciudad / City — Misión original con tráfico, peatones, interiores y niveles por distancia vs recorrido guiado / Original mission or guided route|[IG-26](roadmap/MASTER_BACKLOG.md#ig-26) · Dep. 5–25|
|27|PARTIAL|0.1.x|Plataformas / Hardware — Escenas equivalentes y nativas por separado vs resolución única / Matched plus native display runs|[IG-27](roadmap/MASTER_BACKLOG.md#ig-27) · Dep. 26|
|28|PARTIAL|0.1.x|Métricas / Measurement — Cruzar BC/CB y repetir en frío/caliente vs muestra única / Crossover blocks or single sample|[IG-28](roadmap/MASTER_BACKLOG.md#ig-28) · Dep. 26|
|29|PARTIAL|0.1.0-alpha.2|Regresiones / QA — Hashes de cinco escenarios, imagen y ruta completa vs prueba de arranque / Digests, images and route or smoke test|[IG-29](roadmap/MASTER_BACKLOG.md#ig-29) · Dep. 26|
|30|PARTIAL|0.1.x|Seguridad / Security — Manifiesto local con presupuesto y CSP vs assets remotos / Reviewed catalog and CSP or remote input|[IG-30](roadmap/MASTER_BACKLOG.md#ig-30) · Dep. 15,23|
|31|PARTIAL|0.9.0|Distribución / Packaging — ESM con exports opcionales vs paquetes separados / Optional entries or split packages|[IG-31](roadmap/MASTER_BACKLOG.md#ig-31) · Dep. 2–24|
|32|PARTIAL|0.9.0|Documentación / Guides — Ejemplos ejecutables y guías de migración vs copia manual / Executable examples or manual snippets|[IG-32](roadmap/MASTER_BACKLOG.md#ig-32) · Dep. 31|
|33|PARTIAL|0.1.x|Resistencia / Endurance — Medir proceso y GPU tras reposo vs solo heap / Cooled process and GPU counters or heap only|[IG-33](roadmap/MASTER_BACKLOG.md#ig-33) · Dep. 29|
|34|PARTIAL|0.9.0|Usabilidad / Adoption — Dos equipos externos con plantillas vs control Three.js / Independent template study with a Three.js baseline|[IG-34](roadmap/MASTER_BACKLOG.md#ig-34) · Dep. 31|
|35|PARTIAL|1.0.0|Publicación / Release — Candidata privada, revisión de cambios y migraciones vs publicación inmediata / Private rehearsal or immediate release|[IG-35](roadmap/MASTER_BACKLOG.md#ig-35) · Dep. 0–34|

[IG-36](roadmap/MASTER_BACKLOG.md#ig-36) · Revisión del PR unificado contra main / Human review of the unified PR against main.
