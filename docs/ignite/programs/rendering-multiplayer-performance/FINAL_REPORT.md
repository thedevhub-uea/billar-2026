# IGNITE · Informe / Report · 2026-12-20

**PARTIAL** · [76 fases / 76 phases](PLAN.md) · [Mediciones / Measurements](BENCHMARKS.md) · [Pruebas / Tests](TEST_MATRIX.md) · [Instrucciones / Run locally](README.md)

ES · El registro de la [PR 36](https://github.com/thedevhub-uea/billar-2026/pull/36) recoge 10 fases verificadas, 56 parciales y 10 experimentales. La intervención integra un grafo WebGL opcional, un servidor autoritativo local y herramientas de rendimiento en el SDK existente. El objetivo completo sigue abierto. Las puertas de seguridad, rendimiento sostenido, revisión humana y compatibilidad se evalúan por separado.

EN · The phase ledger for PR 36 records 10 verified, 56 partial and 10 experimental phases. An optional WebGL graph, local authoritative server and performance tools integrate into the existing SDK. The full programme remains open. Security, sustained performance, human review and compatibility have separate gates.

## Resultados / Results

| Área / Area | Evidencia y decisión / Evidence and decision |
| --- | --- |
| Rendering | [Contratos / Contracts](ARCHITECTURE.md) · Grafo, HDR, PMREM, SH, PCF, materiales físicos, reflejo planar, sonda cúbica, AO, SSR, FXAA, bruma, posprocesado, seis perfiles. / Optional passes and six presets, with direct rendering under target pressure. |
| Multiplayer | [Autoridad / Authority](SECURITY.md) · Transporte local v1, salas, interés, instantáneas y deltas, predicción, interpolación y reconexión. Duelo experimental a dos con solver especializado. / Local rooms, replication, prediction, interpolation and recovery. Server-owned two-seat duel retains the specialized solver. |
| Performance | [Datos / Data](BENCHMARKS.md) · Presupuestos, Workers, montaje progresivo, instancing, cargas sintéticas y calidad adaptativa. / Budgets, workers, progressive mounting, instancing, synthetic loads and adaptive quality. |
| SDK | [Subrutas y ejemplos / Entries and examples](README.md) · alpha.3 privada, cambios compatibles de tipo minor. Aplicación 0.1.0, contratos 0.1.0 y versión de guardado del motor 0.2.0 sin cambio. / Private alpha.3, compatible minor-level additions. Application, shared contracts and save engine versions remain unchanged. |

## Evidencia visual / Visual evidence

[Directo / Direct](evidence/chrome-station-direct.jpg) · [FX](evidence/chrome-station.jpg) · [Galería / Gallery](evidence/chrome-gallery.jpg) · [Noche / Night](evidence/chrome-night.jpg) · [Interior](evidence/chrome-inside.jpg) · [Reflejos / Reflections](evidence/chrome-reflection.jpg) · [Bruma / Haze](evidence/chrome-volume.jpg) · [32 luces / lights](evidence/chrome-lights.jpg) · [Profiler](evidence/chrome-profiler.jpg) · [Móvil simulado / Mobile viewport](evidence/chrome-mobile.jpg) · [Obby](evidence/chrome-obby.jpg) · [Mesa / Table](evidence/chrome-table.jpg)

ES · Se corrigió el solapamiento de un banco y la muestra de madera. En las capturas siguen visibles halos en emisivos, siluetas dentadas y el corte lejano de la calle. Las comparaciones direct conservan iluminación, materiales y reflejo planar donde corresponda. En el recorrido hay riesgo de saltos al cambiar sectores, ruido en bruma y desaparición de reflejos en bordes. Las capturas fijas no descartan parpadeos o estelas. No se grabó vídeo sincronizado ni se obtuvo aprobación artística.

EN · A bench intersecting the wood sample was removed. Captures retain emissive halos, aliased silhouettes and a visible street cutoff. Direct comparisons keep lighting, materials and any planar reflection. Sector changes, haze noise and screen-edge reflection loss warrant motion review. Stills cannot rule out flicker or ghosting. No synchronized video or artistic sign-off.

## Criterios de aceptación / Acceptance criteria

| ID | Estado y evidencia / Status and evidence |
| --- | --- |
| 1–4, 19–20 | VERIFIED local · límites del SDK, 266 pruebas, solver conservado, consumidores sin Rapier y host sin renderer / boundaries, preserved solver, optional peers and headless host |
| 5–7 | PARTIAL · [tiempos](evidence/passes.csv) y fallback de memoria probados. Falta cobertura de dispositivos y degradación por efecto / timing and budget fallback tested, device and per-effect degradation coverage open |
| 8–17 | VERIFIED local · autoridad, validación, colas, salas y reanudación. [Límites de seguridad](SECURITY.md) / authority, validation, queues, rooms and resume within local scope |
| 18 | EXPERIMENTAL · dos navegadores y prueba de 12 tiros en proceso / two browsers and in-process 12-shot test |
| 21–23, 25–27, 29–33 | VERIFIED local · profiler, pool, liberación, matrices, LOD, sectores, presupuestos, investigación de picos y regresión / profiler, pool, disposal, matrices, LOD, streaming, budgets, stall analysis and regression tests |
| 24, 28 | PARTIAL · culling por sectores y controlador adaptativo. Oclusión opcional con coste CPU alto / sector culling and adaptive controller, optional occlusion adds CPU cost |
| 34–36 | PARTIAL · jitter sintético, pruebas negativas y resistencia acotada. Faltan WAN y juego largo / synthetic jitter, negative tests and bounded endurance, missing WAN and long gameplay |
| 37–42 | VERIFIED local · 7 + 9 consumidores, Nexus, [API](ARCHITECTURE.md) y datos crudos de ambas direcciones / consumers, showcase, API and raw measurements in both orders |
| 43–46 | Revisión local / local review · [dependencias y licencias](DEPENDENCIES.md), [política](../../../../CONTRIBUTING.md), registros de IA y autoría / dependency, license, Git and AI records |
| 47–50 | [Roadmap](../../ROADMAP.md) actualizado. PR, revisores y CI en GitHub sobre la punta / roadmap updated, see head PR for identity, reviewers and checks |

## GitHub y continuación / GitHub and next steps

ES · Base 085f079165efadb04258466877e0cd2e369b4ae4. Rama codex/ignite-rendering-multiplayer-performance. [Comparación, archivos y commits](https://github.com/thedevhub-uea/billar-2026/compare/085f079165efadb04258466877e0cd2e369b4ae4...codex/ignite-rendering-multiplayer-performance). La PR identifica el SHA final sin autorreferencia. Santiago Fernández Sánchez (@S-Santiago) es el responsable. Asistencia de Codex, OpenAI, GPT-6, esfuerzo desconocido, en diseño, código, ensayos, documentación y preparación de PR. Sin tocar otras ramas, publicar paquetes, desplegar o fusionar.

EN · The comparison links base, branch, files and commits. The PR supplies its final SHA without a self-reference. Santiago Fernández Sánchez (@S-Santiago) owns the change. Codex from OpenAI, GPT-6 with unknown effort, assisted design, implementation, tests, documentation and PR preparation. Other branches remain untouched. No release, deployment or merge.

[Riesgos / Risks](RISKS.md) · [Límites / Limits](LIMITATIONS.md) · [Continuar / Resume](RESUME.md) · [ADR](DECISIONS.md)
