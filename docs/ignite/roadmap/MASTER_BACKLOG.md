# Registro técnico / Engineering backlog

## 2026-12-21 · [Pocket Chaos · Entrega web y servicio](../programs/pocket-chaos-production-readiness/RISKS.md)

ES · P0 para identidad, ruta WSS y restauración en destino. P1 para pruebas en dos equipos y moderación. No ampliar cupos sin perfiles del host de destino.

EN · P0 for identity, WSS and restore on target infrastructure. P1 for two-device QA and moderation. Do not raise limits without target profiles.

### Histórico / Historical

## 2026-12-20 · [Pocket Chaos · alpha.4](../programs/pocket-chaos-multiplayer-stability/PLAN.md)

ES · P1 para IGN-MP-040 y 050 en redes autorizadas, 094 para intervalos y 095 para medir el coste de jugar y alojar. IGN-PF-073 y 087 conservan las tareas de diagnóstico y tamaño. Mantener la revisión humana separada del resultado de CI.

EN · Prioritize IGN-MP-040 and 050 on authorized networks, 094 for tick intervals and 095 for hosting impact. IGN-PF-073 and 087 retain diagnostics and size work. Human review remains independent of CI results.

## 2026-12-20 · [Nexus · alpha.3](../programs/rendering-multiplayer-performance/PLAN.md)

ES · Cruzar AR-007–021, MP-022–037, EP-038–055 y SEC-034/069 con los criterios originales. Prioridad P1 para picos urbanos, sobrecoste del SDK, identidad y pruebas WAN. El plan de 36 fases mantiene sus salidas.

EN · Cross-reference the rendering, network, performance and security workstreams with the original exit tests. P1 covers urban spikes, package growth, identity and WAN tests. All 36 original phase gates remain in force.

[Plan / Roadmap](../ROADMAP.md) · [Historial / History](../PROGRESS.md) · [Protocolo / Protocol](../integration/PROTOCOL.md)

ES · Cada ID es un frente de trabajo estable, asociado al número de fase original. PARTIAL significa que hay una base utilizable y queda trabajo para la salida descrita. P0 antes de integrar, P1 antes de afirmar soporte o cerrar el hito, P2 investigación y extensión. Un hito es un criterio de salida, sin fecha. Las dependencias numeradas se refieren a capacidades base de las fases indicadas. Usar además los prerrequisitos del hito en el plan. Registrar cada cambio de estado con SHA y prueba adversa. Los criterios son objetivos de validación futura.

EN · Each stable ID maps to an original phase. PARTIAL indicates existing work and an open exit test. P0 gates the current integration, P1 gates support claims or milestone exit and P2 covers research. Numbered dependencies refer to the current baseline of those phases, together with the prerequisites in the roadmap. Record evidence and commit for every status change. Future acceptance criteria are targets.

Estados / States · NOT_STARTED, IN_PROGRESS, IMPLEMENTED, VERIFIED, PARTIAL, BLOCKED, DEFERRED, REJECTED.

**Antes de integrar / Before integration** · IG-02, IG-29 y IG-36. Revisar también [PC-01](../../optimization/implementation/KNOWN-LIMITATIONS.md). La validación en Apple corresponde a IG-27 y queda fuera de esta puerta. / Check PC-01 as well. Apple testing gates future compatibility claims.

## IG-00

**Referencia / Baseline** · P1 · PARTIAL · 0.1.x · Dep. 5580c53

- Motivación y riesgo / Need and risk — Revisiones mezcladas sesgan costes / Mixed revisions bias costs.
- Propuesta y alternativa / Proposal and alternative — Fijar A–E por SHA vs comparar la última rama / Pin A–E instead of comparing moving branches.
- Prueba, métrica y salida / Test, metric and exit — Repetir BC y CB, mismo preset, escena y resolución. Publicar P50/P95/P99 y hashes / Match frame inputs and publish both orders.
- [Código / Code](../../optimization/implementation/paired.mjs) · [Referencia / Evidence](../integration/INTEGRATION_PLAN.md)

## IG-01

**Investigación / Research** · P2 · PARTIAL · 0.4.0 · Dep. 0

- Motivación y riesgo / Need and risk — El solver de agua disipa energía / Flow is dissipative.
- Propuesta y alternativa / Proposal and alternative — Comparar diferencias finitas con volúmenes finitos / Compare finite differences and volumes.
- Prueba, métrica y salida / Test, metric and exit — Misma malla y dt. Publicar error de volumen y momento, ms por celda y licencias / Matched grids, momentum, mass and provenance.
- [Código / Code](../../optimization/lab/probes.mjs) · [Referencia / Evidence](../research/sierra-water-analysis.md)

## IG-02

**Adaptadores / Adapters** · P0 · PARTIAL · 0.1.0-alpha.2 · Dep. 0

- Motivación y riesgo / Need and risk — Duplicar feedback altera las partidas / Duplicate feedback changes play.
- Propuesta y alternativa / Proposal and alternative — Inyectar una vez vs importar el juego en el motor / Prefer a single injected callback over game imports.
- Prueba, métrica y salida / Test, metric and exit — Repetir cámara 6/V, cinco tiros y carga tras actualizar main. Cero eventos duplicados, hashes iguales / Retest after refresh.
- [Código / Code](../../../src/adapters/ignite/sandbox.ts) · [Referencia / Evidence](../integration/INTEGRATION_PLAN.md)

## IG-03

**Runtime / Runtime** · P1 · PARTIAL · 0.1.x · Dep. 2

- Motivación y riesgo / Need and risk — Una excepción puede repetir efectos parciales / Errors can repeat partial updates.
- Propuesta y alternativa / Proposal and alternative — Pausa con descarte vs restauración transaccional / Compare dropping debt with rollback.
- Prueba, métrica y salida / Test, metric and exit — Inyectar error en cada fase y reanudar dos mundos. Cero pasos repetidos y tiempo descartado trazable / Inject every phase, check ticks and dropped time.
- [Código / Code](../../../src/ignite/sdk/runtime.ts) · [Referencia / Evidence](../../../tests/ignite/stability.test.ts)

## IG-04

**Entidades / Entities** · P1 · PARTIAL · 0.3.0 · Dep. 3

- Motivación y riesgo / Need and risk — IDs obsoletos al reabrir / Stale persisted IDs.
- Propuesta y alternativa / Proposal and alternative — Esquema de jerarquía versionado vs comandos de reconstrucción / Versioned graphs or replay.
- Prueba, métrica y salida / Test, metric and exit — Reabrir árbol de 10000 entidades, rechazar ciclos y referencias rotas. Comparar padres y matrices / Exact topology and bounded transform error.
- [Código / Code](../../../src/ignite/sdk/entities.ts) · [Referencia / Evidence](../API_REFERENCE.md)

## IG-05

**Rapier / Rigid bodies** · P1 · PARTIAL · 0.4.0 · Dep. 3

- Motivación y riesgo / Need and risk — CCD y restricciones sensibles a dt / Timestep-sensitive contacts.
- Propuesta y alternativa / Proposal and alternative — Subpasos selectivos vs paso global menor / Selective substeps or smaller global step.
- Prueba, métrica y salida / Test, metric and exit — Variar masas, fricción y apilado. Comparar snapshots, penetración y momento, sin túneles en el corpus / Compare contact order, penetration and momentum.
- [Código / Code](../../../src/ignite/sdk/physics.ts) · [Referencia / Evidence](../../../tests/ignite/physics-sdk.test.ts)

## IG-06

**Personajes / Characters** · P1 · PARTIAL · 0.4.0 · Dep. 5

- Motivación y riesgo / Need and risk — Soporte inclinado o giratorio / Moving slopes and rotation.
- Propuesta y alternativa / Proposal and alternative — Ancla local y barrido vs desplazamiento nativo / Local anchor with sweep or backend movement.
- Prueba, métrica y salida / Test, metric and exit — Obby completo con teclado y mando, pendiente, escalón, salto y respawn. Error de apoyo menor de 5 cm, sin atravesar muro / Finish Obby and bound drift.
- [Código / Code](../../../src/ignite/sdk/physics.ts) · [Referencia / Evidence](../../../tests/ignite/continuity.test.ts)

## IG-07

**Vehículos / Vehicles** · P1 · PARTIAL · 0.4.0 · Dep. 5

- Motivación y riesgo / Need and risk — Adherencia aproximada / Simplified grip.
- Propuesta y alternativa / Proposal and alternative — Calibrar curvas de neumático vs conservar rayos arcade / Tire curves or arcade rays.
- Prueba, métrica y salida / Test, metric and exit — Medir frenada desde velocidades iguales, giro y pendiente ±5° en tres suelos. Exigir menor distancia al frenar y publicar contacto / Matched speed, turn and braking distances.
- [Código / Code](../../../src/ignite/sdk/physics.ts) · [Referencia / Evidence](../../../tests/ignite/stability.test.ts)

## IG-08

**Textiles / Cloth** · P2 · PARTIAL · 0.4.0 · Dep. 4

- Motivación y riesgo / Need and risk — Campos locales sin deformación persistente / No persistent deformation.
- Propuesta y alternativa / Proposal and alternative — Comparar PBD y XPBD y campo por tesela / Compare PBD and XPBD with tiled pressure.
- Prueba, métrica y salida / Test, metric and exit — Medir extensión, error tras descarga y coste por fibra. Mantener escala nominal y revisar contacto y estela / Compare strain, unloading and optical continuity.
- [Código / Code](../../../src/ignite/sdk/fields.ts) · [Referencia / Evidence](../../optimization/implementation/PHASE-03-04-HYBRID-TEXTILE.md)

## IG-09

**Agua / Fluids** · P1 · PARTIAL · 0.4.0 · Dep. 5

- Motivación y riesgo / Need and risk — Caudal abierto, sedimentos y erosión pueden perder masa / Open flow risks mass loss.
- Propuesta y alternativa / Proposal and alternative — Balance de flujos y oleaje espectral separado vs cuenca cerrada / Flux boundary plus separate waves or closed basin.
- Prueba, métrica y salida / Test, metric and exit — Ensayo de canal, frente seco, corriente y calado. Publicar entrada−salida, momento y convergencia. Retener error de calado inferior a 5 mm en cajas / Channel and box regressions.
- [Código / Code](../../../src/ignite/sdk/fields.ts) · [Referencia / Evidence](../../../tests/ignite/validation.test.ts)

## IG-10

**Render / Rendering** · P1 · PARTIAL · 0.2.0 · Dep. 3

- Motivación y riesgo / Need and risk — Pases extra compiten por memoria / Passes contend for memory.
- Propuesta y alternativa / Proposal and alternative — Grafo con objetivos compartidos vs lista de pases. Probar sombras, SSR, SSAO, bloom, refracción y reflejo planar / Graph or pass list with shared targets.
- Prueba, métrica y salida / Test, metric and exit — Alternar cada pase con imagen fija. Exigir restauración y registrar ms GPU, MiB y error perceptual por perfil / Isolate passes and recover contexts.
- [Código / Code](../../../src/ignite/sdk/graphics.ts) · [Referencia / Evidence](../integration/rtx-20261217/water-passes.json)

## IG-11

**Materiales / Materials** · P2 · PARTIAL · 0.2.0 · Dep. 10

- Motivación y riesgo / Need and risk — Descarga y bandas en HDR / Texture costs and banding.
- Propuesta y alternativa / Proposal and alternative — Texturas comprimidas y sondas vs lightmaps / Compressed maps and probes or lightmaps.
- Prueba, métrica y salida / Test, metric and exit — Comparar galería, tono, mipmaps, coste de decodificar y pérdida de contexto. Cero materiales negros / Gallery, tone mapping, bytes and decode time.
- [Código / Code](../../../src/ignite/sdk/graphics.ts) · [Referencia / Evidence](../MATERIALS.md)

## IG-12

**Terreno / Terrain** · P1 · PARTIAL · 0.3.0 · Dep. 4,5

- Motivación y riesgo / Need and risk — Costuras al cambiar detalle / LOD cracks.
- Propuesta y alternativa / Proposal and alternative — Bordes compartidos vs faldones. Probar HLOD, impostores y vegetación / Shared borders or skirts with vegetation tiers.
- Prueba, métrica y salida / Test, metric and exit — Cruzar costuras en ambos sentidos, comparar alturas y rayos en plano con error menor de 0,1 mm. Medir llamadas y culling / Bidirectional seam and collider checks.
- [Código / Code](../../../src/ignite/sdk/fields.ts) · [Referencia / Evidence](../../../tests/ignite/continuity.test.ts)

## IG-13

**Atmósfera / Atmosphere** · P2 · PARTIAL · 0.8.0 · Dep. 10

- Motivación y riesgo / Need and risk — Saltos día-noche y de exposición / Daylight discontinuities.
- Propuesta y alternativa / Proposal and alternative — Interpolar clima por región vs curva global / Regional weather or global curve.
- Prueba, métrica y salida / Test, metric and exit — Repetir 24 h simuladas y restaurar al anochecer. Comparar luminancia, tiempos y semillas / Reproduce lighting after time jumps.
- [Código / Code](../../../src/ignite/sdk/graphics.ts) · [Referencia / Evidence](../ATMOSPHERE.md)

## IG-14

**Efectos / Effects** · P1 · PARTIAL · 0.2.0 · Dep. 4,10

- Motivación y riesgo / Need and risk — Transparencia y decals saturan pantalla / Alpha and decal pressure.
- Propuesta y alternativa / Proposal and alternative — Prioridad por cobertura y duración vs cupos fijos / Screen coverage and lifetime or fixed quotas.
- Prueba, métrica y salida / Test, metric and exit — Ensayar seis niveles por familia, registrar ocupación y P95 GPU. Evitar pérdidas de recompensas y respetar movimiento reducido / Measure coverage and preserve reward visibility.
- [Código / Code](../../../src/ignite/sdk/world.ts) · [Referencia / Evidence](../../optimization/implementation/RTX-20261217.md)

## IG-15

**Recursos / Assets** · P1 · PARTIAL · 0.1.x · Dep. 3

- Motivación y riesgo / Need and risk — Texturas decodificadas exceden bytes de entrada / Decoded textures amplify allocation.
- Propuesta y alternativa / Proposal and alternative — Inspección previa de imágenes y cuotas vs catálogo precocinado / Image inspection or prebuilt catalog.
- Prueba, métrica y salida / Test, metric and exit — Abortar antes y después de decodificar, rechazar sobrepresupuesto, contar disposiciones y MiB. Ninguna referencia externa / Abort at both boundaries, verify disposal.
- [Código / Code](../../../src/ignite/sdk/assets.ts) · [Referencia / Evidence](../../../tests/ignite/assets.test.ts)

## IG-16

**Sectores / Streaming** · P1 · PARTIAL · 0.3.0 · Dep. 5,10

- Motivación y riesgo / Need and risk — Picos y estado perdido al regresar / Hitches and lost revisits.
- Propuesta y alternativa / Proposal and alternative — Cola por tiempo y persistencia de diferencias vs precarga síncrona. Evaluar origen flotante / Time slicing and deltas or synchronous loading.
- Prueba, métrica y salida / Test, metric and exit — Recorrer 60 min con teletransporte y vuelta. Preservar cambios, cero huecos, medir P99, cuerpos, memoria y error de posición / Preserve revisits, track residency and precision.
- [Código / Code](../../../src/ignite/sdk/world.ts) · [Referencia / Evidence](../../../scripts/ignite-travel.mjs)

## IG-17

**Coste gráfico / GPU timing** · P1 · PARTIAL · 0.1.x · Dep. 10

- Motivación y riesgo / Need and risk — Reducir escala en una espera de pantalla / Mistaking refresh for load.
- Propuesta y alternativa / Proposal and alternative — Consultas GPU y ventanas CPU vs preset manual / Timer windows or fixed preset.
- Prueba, métrica y salida / Test, metric and exit — Simular consulta ausente o inválida, límite CPU y refresco. Exigir histéresis y recuperación sin cambiar el solver / Track scale changes and recovery.
- [Código / Code](../../../src/ignite/sdk/timing.ts) · [Referencia / Evidence](../../../tests/resolution-controller.test.ts)

## IG-18

**Animación / Animation** · P2 · PARTIAL · 0.6.0 · Dep. 10

- Motivación y riesgo / Need and risk — Deriva de esqueleto y clips retenidos / Skeleton drift and retained clips.
- Propuesta y alternativa / Proposal and alternative — Retargeting con pose base vs clips específicos / Reference pose or bespoke clips.
- Prueba, métrica y salida / Test, metric and exit — Alternar mezcla, pausar, clonar y liberar 100 actores. Medir pose y pistas activas tras retirar / Bound pose error and release tracks.
- [Código / Code](../../../src/ignite/sdk/graphics.ts) · [Referencia / Evidence](../ANIMATION.md)

## IG-19

**Navegación / Navigation** · P2 · PARTIAL · 0.6.0 · Dep. 4

- Motivación y riesgo / Need and risk — Obstáculos invalidan rutas / Paths become stale.
- Propuesta y alternativa / Proposal and alternative — Navmesh por sector y árboles de comportamiento vs A* local / Tiled navmesh and trees or local grid.
- Prueba, métrica y salida / Test, metric and exit — Bloquear una calle durante el viaje y descargar su sector. Replanificar o parar sin choque. Medir P95 de consultas / Replan or stop without impact.
- [Código / Code](../../../src/ignite/sdk/world.ts) · [Referencia / Evidence](../NAVIGATION.md)

## IG-20

**Audio / Audio** · P2 · PARTIAL · 0.6.0 · Dep. 3

- Motivación y riesgo / Need and risk — Voces retenidas o distorsión / Retained voices or clipping.
- Propuesta y alternativa / Proposal and alternative — Bus espacial por zona vs estéreo simple / Spatial buses or stereo.
- Prueba, métrica y salida / Test, metric and exit — Escuchar con auriculares, perder foco, cambiar escena y silenciar. Verificar límites de voces y cierre del contexto / Check voice caps, mute and shutdown.
- [Código / Code](../../../src/ignite/sdk/platform.ts) · [Referencia / Evidence](../AUDIO.md)

## IG-21

**Controles / Input** · P1 · PARTIAL · 0.1.x · Dep. 3

- Motivación y riesgo / Need and risk — Estado atascado al perder foco / Stuck input after focus loss.
- Propuesta y alternativa / Proposal and alternative — Mapa por dispositivo y zonas muertas vs esquema fijo / Device profiles or fixed bindings.
- Prueba, métrica y salida / Test, metric and exit — Dos dedos, mando real, ratón, teclado y reconexión. Cero pulsaciones retenidas o repetidas y medir respuesta / Verify edge counts and latency.
- [Código / Code](../../../src/ignite/sdk/input.ts) · [Referencia / Evidence](../INPUT.md)

## IG-22

**Composición / Gameplay** · P2 · PARTIAL · 0.6.0 · Dep. 3–7

- Motivación y riesgo / Need and risk — Guardados incompatibles / Incompatible saves.
- Propuesta y alternativa / Proposal and alternative — Componentes serializables con migración vs registro de eventos / Versioned state or event replay.
- Prueba, métrica y salida / Test, metric and exit — Restaurar dos juegos de distinto género, verificar resultados, no duplicar entidades y comparar tamaño / Check restore parity and save bytes.
- [Código / Code](../../../src/ignite/sdk/game.ts) · [Referencia / Evidence](../../../tests/storage/save-manager.test.ts)

## IG-23

**Red / Networking** · P1 · PARTIAL · 0.6.0 · Dep. 3

- Motivación y riesgo / Need and risk — Autoridad y pérdidas sin probar / Authority and packet loss unknown.
- Propuesta y alternativa / Proposal and alternative — Servidor con reconciliación e interpolación vs turnos / Authoritative prediction and correction or turns.
- Prueba, métrica y salida / Test, metric and exit — Inyectar retraso, pérdida, desorden y reconexión. Ninguna recompensa desde cliente. Medir error, paquetes y recuperación / Test adversarial ordering and reconnect.
- [Código / Code](../../../src/ignite/sdk/platform.ts) · [Referencia / Evidence](../NETWORKING.md)

## IG-24

**WebGPU / Compute** · P2 · PARTIAL · 0.7.0 · Dep. 10

- Motivación y riesgo / Need and risk — Divergencia y pérdida de dispositivo / Device loss and drift.
- Propuesta y alternativa / Proposal and alternative — Storage buffers, culling y dibujo indirecto vs WebGL 2 y CPU / Compute and indirect draws or CPU fallback.
- Prueba, métrica y salida / Test, metric and exit — Comparar partículas y simulación con referencia, perder dispositivo y repetir. Medir copia, memoria y error / Require fallback and backend parity table.
- [Código / Code](../../../src/ignite/sdk/webgpu.ts) · [Referencia / Evidence](../../../tests/browser/sdk-probe.ts)

## IG-25

**Studio / Tooling** · P2 · PARTIAL · 0.5.0 · Dep. 10

- Motivación y riesgo / Need and risk — Herramientas dentro de builds / Editor dependency leakage.
- Propuesta y alternativa / Proposal and alternative — Inspector y CLI independientes vs superposición de depuración / Separate editor and CLI or debug overlay.
- Prueba, métrica y salida / Test, metric and exit — Editar escena, entidad, material, prefab, terreno, VFX y luz. Reabrir y exportar con cero módulos de editor / Round trip through asset browser and physics debugger.
- [Código / Code](../../../src/labs/lab.ts) · [Referencia / Evidence](../GETTING_STARTED.md)

## IG-26

**Ciudad / City** · P2 · PARTIAL · 0.8.0 · Dep. 5–25

- Motivación y riesgo / Need and risk — Sistemas aislados no prueban una misión / Separate demos miss interactions.
- Propuesta y alternativa / Proposal and alternative — Misión original con tráfico, peatones, interiores y niveles por distancia vs recorrido guiado / Original mission or guided route.
- Prueba, métrica y salida / Test, metric and exit — Conducir, caminar, entrar, cambiar el clima y regresar. Validar objetivo y estado con P99, memoria y NPC activos / Complete the mission under budget.
- [Código / Code](../../../src/labs/city.ts) · [Referencia / Evidence](../WORLD_STREAMING.md)

## IG-27

**Plataformas / Hardware** · P1 · PARTIAL · 0.1.x · Dep. 26

- Motivación y riesgo / Need and risk — El tope de refresco oculta diferencias / Refresh cap hides headroom.
- Propuesta y alternativa / Proposal and alternative — Escenas equivalentes y nativas por separado vs resolución única / Matched plus native display runs.
- Prueba, métrica y salida / Test, metric and exit — Registrar DPR, térmica, GPU, presión y datos a 15/30/60 min. Solo asignar perfil al dispositivo probado / Separate hardware and software results.
- [Código / Code](../../../scripts/ignite-travel.mjs) · [Referencia / Evidence](../integration/PROTOCOL.md)

## IG-28

**Métricas / Measurement** · P1 · PARTIAL · 0.1.x · Dep. 26

- Motivación y riesgo / Need and risk — Muestras cortas y orden de ejecución / Order effects.
- Propuesta y alternativa / Proposal and alternative — Cruzar BC/CB y repetir en frío/caliente vs muestra única / Crossover blocks or single sample.
- Prueba, métrica y salida / Test, metric and exit — Guardar JSON con versión, CSV y todos los tiempos. Repetir si la conclusión cambia con el orden / Rerun on order reversal, compare P50–P99.
- [Código / Code](../../../scripts/ignite-bench.mjs) · [Referencia / Evidence](../integration/rtx-20261217/cpu.json)

## IG-29

**Regresiones / QA** · P0 · PARTIAL · 0.1.0-alpha.2 · Dep. 26

- Motivación y riesgo / Need and risk — Cambios de física o cámara silenciosos / Silent regressions.
- Propuesta y alternativa / Proposal and alternative — Hashes de cinco escenarios, imagen y ruta completa vs prueba de arranque / Digests, images and route or smoke test.
- Prueba, métrica y salida / Test, metric and exit — Repetir Worker y fallback, 6/V, guardar, recuperar, Obby y ocho demos. Cero errores inesperados, documentar skips / Reject mismatches and review skipped devices.
- [Código / Code](../../../tests/browser/labs.spec.ts) · [Referencia / Evidence](../integration/rtx-20261217/pocket/chrome-latency.json)

## IG-30

**Seguridad / Security** · P1 · PARTIAL · 0.1.x · Dep. 15,23

- Motivación y riesgo / Need and risk — Modelo enorme, permisos o dependencia vulnerable / Allocation and supply risk.
- Propuesta y alternativa / Proposal and alternative — Manifiesto local con presupuesto y CSP vs assets remotos / Reviewed catalog and CSP or remote input.
- Prueba, métrica y salida / Test, metric and exit — Repetir auditorías, GLB inválido, PWA sin conexión y servidor real. Rechazar fuentes ajenas, mantener permisos mínimos / Verify policy headers and blocked imports.
- [Código / Code](../../../src/ignite/sdk/assets.ts) · [Referencia / Evidence](../SECURITY.md)

## IG-31

**Distribución / Packaging** · P1 · PARTIAL · 0.9.0 · Dep. 2–24

- Motivación y riesgo / Need and risk — Duplicidad y arranque WASM / Duplicate imports and WASM startup.
- Propuesta y alternativa / Proposal and alternative — ESM con exports opcionales vs paquetes separados / Optional entries or split packages.
- Prueba, métrica y salida / Test, metric and exit — Instalar en un segundo equipo con caché fría y cargada. Cero Rapier en control y medir JS, gzip, Brotli, solicitudes y arranque / Verify actual transfers.
- [Código / Code](../../../scripts/ignite-package.mjs) · [Referencia / Evidence](../integration/rtx-20261217/sizes.json)

## IG-32

**Documentación / Guides** · P1 · PARTIAL · 0.9.0 · Dep. 31

- Motivación y riesgo / Need and risk — Ejemplos caducados / Stale docs.
- Propuesta y alternativa / Proposal and alternative — Ejemplos ejecutables y guías de migración vs copia manual / Executable examples or manual snippets.
- Prueba, métrica y salida / Test, metric and exit — Colaborador nuevo completa dos escenas en español e inglés. Medir tiempo, enlaces rotos y errores de tipos. Exigir cero imports privados / Measure time and reject invalid links.
- [Código / Code](../../../examples/ignite/first.ts) · [Referencia / Evidence](../GETTING_STARTED.md)

## IG-33

**Resistencia / Endurance** · P1 · PARTIAL · 0.1.x · Dep. 29

- Motivación y riesgo / Need and risk — Contadores JS no cubren memoria nativa / JS counters miss native allocations.
- Propuesta y alternativa / Proposal and alternative — Medir proceso y GPU tras reposo vs solo heap / Cooled process and GPU counters or heap only.
- Prueba, métrica y salida / Test, metric and exit — 100 montajes, pérdida por perfil, recorrido 60 min y descarga. Sin crecimiento repetido de mínimos ni referencias vivas / Check cooled floors and residual handles.
- [Código / Code](../../../tests/browser/labs-profile.spec.ts) · [Referencia / Evidence](../integration/rtx-20261217/lifetimes.json) · [60 min](../integration/rtx-20261217/city-hour.json) · [Memoria de Chrome tras cierre / Chrome memory after close](../integration/rtx-20261217/confirm/recovery.json)

## IG-34

**Usabilidad / Adoption** · P1 · PARTIAL · 0.9.0 · Dep. 31

- Motivación y riesgo / Need and risk — Plantillas propias ocultan fricción / Internal examples hide friction.
- Propuesta y alternativa / Proposal and alternative — Dos equipos externos con plantillas vs control Three.js / Independent template study with a Three.js baseline.
- Prueba, métrica y salida / Test, metric and exit — Misma escena interactiva. Registrar tiempo, líneas, errores y encuesta. Ambos equipos compilan solo con exports públicos / Require both teams to ship local builds.
- [Código / Code](../../../scripts/ignite-isolated.mjs) · [Referencia / Evidence](../integration/rtx-20261217/isolated.json)

## IG-35

**Publicación / Release** · P1 · PARTIAL · 1.0.0 · Dep. 0–34

- Motivación y riesgo / Need and risk — Prometer estabilidad sin migración / Premature stability.
- Propuesta y alternativa / Proposal and alternative — Candidata privada, revisión de cambios y migraciones vs publicación inmediata / Private rehearsal or immediate release.
- Prueba, métrica y salida / Test, metric and exit — Reproducir builds, licencias, migraciones y matriz soportada en varios juegos. Cero bloqueantes, aprobaciones humanas trazables / Require reproducible builds and sign-off.
- [Código / Code](../../../scripts/ignite-boundaries.mjs) · [Referencia / Evidence](../PROVENANCE.md)

## IG-36

**Integración humana / Human integration** · P0 · BLOCKED · 0.1.0-alpha.2 · Dep. IG-02, IG-29, revisión humana / human review

- ES · Usar un único PR de codex/ignite-consolidation. Riesgo de duplicar el trabajo de #19 si se reaplica. Conservar ambos orígenes, comprobar el mapa de árboles y preferir un commit de fusión que mantenga los SHA corregidos. Si main cambia, actualizar la rama, revisar el diff y repetir controles y aprobaciones.
- EN · Keep the two original heads as historical references and review the consolidated branch once. A merge commit preserves the corrected history. Squashing would obscure the per-commit attribution. Leave [M1](../integration/M1-FOLLOW-UP.md) for a separate PR.
- Salida / Exit — [Mapa](../integration/commit-map.csv) verificado, cero conflictos o hilos abiertos, dist y shared intactos, cuatro checks verdes en el último SHA y revisión de otro grupo y CODEOWNERS. / Verify trees, clean diff, all four checks and independent approval on the current head.
- [Procedimiento / Policy](../../../CONTRIBUTING.md) · [Inventario / Inventory](../integration/INTEGRATION_PLAN.md)
