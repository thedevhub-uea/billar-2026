# Deuda / Debt

|Riesgo / Risk|Evidencia / Evidence|Acción / Action|
|---|---|---|
|High|app.ts imports effects and audio, tracker uses @shared|Inyectar desde adaptador / inject from adapter|
|High|View.apply changes world.hz and iterations, game-physics resets to 480/3, events 120 Hz|No migrar el solver / keep solver and compare output hash|
|Medium|world.advance substeps by 0.17 R, floating accumulator epsilon 1e-12, nested contact vectors at module scope|Sin reentrada / avoid reentrant contact callbacks. Test same seeds|
|Medium|View selects first canvas, config/textile shared, App binds window, context restore reloads page|Instancias independientes en SDK / isolate SDK ownership|
|Medium|render.ts disposes post target and forces context loss, no traversal of cached tables/sticks/wear, Meter queues up to six GPU queries|Riesgo al remontar, fuga no medida / remount risk, no measured leak|
|Medium|fibers.ts 24 potential ribbon batches, 512-wide float descriptors, post.ts fence continuation plus fullscreen pass, 2048² number texture, procedural maps, per-ball materials|Medir llamadas reales y primera compilación / measure actual calls and cold shaders. Batches are not draw counts|
|Low|World impact clones p and direction before impulse cut, particles has separate pool, engine duplicates loop and bus semantics|Conservar eventos de baja intensidad / retain low impulse events. Benchmark before pooling|

ES · CI no mide GPU, suspensión, shader stalls ni memoria prolongada. El protocolo de guardados usa ENGINE_VERSION 0.2.0 y contratos 0.1.0.
EN · CI does not measure GPU, suspension, shader stalls or long-term memory. Keep save versions intact.
