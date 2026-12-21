# IGNITE · Hoja de ruta / Roadmap

## 2026-12-21 · [Pocket Chaos · Entrega web y servicio](programs/pocket-chaos-production-readiness/PLAN.md)

ES · Probar emisión de cuentas, WSS, volumen y sondas con operación. Conservar dos salas por instancia. Siguen abiertos los picos urbanos, WebGPU, TAA, HLOD, GI dinámica, KTX2 y equipos Apple.

EN · Validate account assertions, WSS, storage and probes with operations. Keep two rooms per instance. Urban spikes, WebGPU, TAA, HLOD, dynamic GI, KTX2 and Apple hardware remain open.

### Histórico / Historical

## 2026-12-20 · [Pocket Chaos · alpha.4](programs/pocket-chaos-multiplayer-stability/PLAN.md)

ES · El duelo por turnos de Gameplay & Multiplayer ya usa el solver de Pocket Chaos en cuatro modalidades. Priorizar la validación privada entre dos equipos y la estabilidad del tick. Las 76 fases de Nexus siguen en su registro original. TAA, GI dinámica, HLOD, KTX2, WebGPU y Apple conservan sus salidas anteriores.

EN · Turn-based play now uses the Pocket Chaos solver across four modes. Prioritize a private two-machine trial and tick stability. The 76 Nexus phases remain in their original ledger. TAA, dynamic GI, HLOD, KTX2, WebGPU and Apple retain their prior acceptance gates.

## 2026-12-20 · [Nexus · alpha.3](programs/rendering-multiplayer-performance/PLAN.md)

ES · Advanced Rendering (0.2) y Extreme Performance siguen parciales. El grafo WebGL, los perfiles y el instancing ya tienen mediciones. World Engine (0.3) prepara sectores visuales. Se adelanta la autoridad de Gameplay & Multiplayer (0.6) para probar los contratos antes de estabilizar el SDK (0.9). Faltan identidad, WAN, navegación y sistemas de gameplay. WebGPU & Compute (0.7) conserva su sonda. Ninguna demo cierra un hito ni cambia el objetivo 1.0.

EN · Advanced Rendering (0.2) and Extreme Performance remain partial with measured WebGL passes, profiles and instancing. World Engine (0.3) prepares visual cells. The authority slice of Gameplay & Multiplayer (0.6) moved forward to test contracts ahead of SDK stabilization (0.9). Identity, WAN, navigation and gameplay remain open. WebGPU & Compute (0.7) retains its probe. Demo coverage leaves milestone gates and the 1.0 goal intact.

Interactive Graphics and Next-generation Integrated Technology Engine · The Dev Hub · 18-12-2026

[IG-33](roadmap/MASTER_BACKLOG.md#ig-33) · [Trayecto de 60 minutos / 60-minute drive](integration/rtx-20261217/city-hour.json) · [Recuperación / Recovery](integration/rtx-20261217/confirm/recovery.json). El ensayo de Windows mantiene abierta la revisión de picos largos y memoria en otros equipos. / Investigate the slow windows and check memory on other devices before closing this milestone.

**ES** · Este es el plan canónico. Queremos que un equipo pueda crear un juego 3D original para la web a partir de una escena pequeña, añadir únicamente los módulos necesarios y medir el coste antes de crecer. Pocket Chaos protege el caso de precisión. El resto de consumidores cubre plataformas, aventura, exploración urbana, conducción y simulación. Construcción, deportes, sandbox y multijugador son objetivos a largo plazo. La referencia de complejidad es una ciudad pequeña de principios de los 2000, con contenido propio.

**EN** · This is the canonical plan. A club team should be able to start with a small web scene, choose only the modules it needs and measure their cost. Precision billiards is the first consumer. Platformers, adventure, driving and simulation test reuse. Construction, sports, sandbox games and multiplayer are longer-term goals. An original small city provides an early-2000s scale reference. Do not copy protected content.

[Estado de las 36 fases / All 36 phases](PROGRESS.md) · [Tareas y pruebas / Work and tests](roadmap/MASTER_BACKLOG.md) · [Continuar / Resume](RESUME.md) · [Informe / Report](integration/FINAL_INTEGRATION_REPORT.md) · [Protocolo / Protocol](integration/PROTOCOL.md)

## Criterios de diseño / Design principles

1. **ES** · Una API ESM con declaraciones TypeScript y límites comprobables. El SDK ignora las reglas y los recursos de cada juego. Los adaptadores inyectan efectos, almacenamiento y puertos. Los laboratorios usan solo exports públicos. **EN** · Keep one typed ESM boundary. Inject application concerns through adapters. Labs and independent builds exercise public entries.
2. **ES** · Tiempo fijo, reloj visual separado e interpolación. Conserva el solver especializado y su reloj. El mundo generalista usa Rapier opcional. **EN** · Separate fixed simulation, presentation and resource lifetime. Preserve billiards timing. Use the optional Rapier backend for general worlds.
3. **ES** · Cada sistema tiene un propietario y una vía de cierre tras error, cancelación o pérdida de contexto. El coste incluye memoria, descarga, cola de latencia y accesibilidad. **EN** · Every system needs an owner and an error, cancellation and context-loss path. Budget memory, transfer, tail latency and accessibility together.
4. **ES** · Priorizar CPU y WebGL 2 como referencias medibles. Añadir rutas avanzadas con pruebas de paridad, alternativa y coste real de mantenimiento. **EN** · Treat CPU and WebGL 2 as measured references. Require parity tests, a fallback and a maintenance case for each optional path.

## Qué se puede usar / Current capabilities

| Alcance / Scope | Evidencia y frontera / Evidence and boundary |
|---|---|
| Implementado / Implemented | Runtime, Lifetime, Events, grafo Object3D con componentes, input, audio procedural, animación, A* en cuadrícula, Stage, partículas, terreno, agua, sectores y adaptador físico. / Runtime, scene graph, controls, procedural audio, animation, grid pathfinding, rendering, particles, terrain, water, sectors and physics composition. [API](API_REFERENCE.md) · [ADR](adr/001-boundaries.md) |
| Verificado en casos locales / Locally verified | Ocho demos, seis proyectos físicos y un control visual. Pruebas numéricas, continuidad de cámara, restauración, compilaciones privadas y medidas RTX. / Eight demos, six physical consumers, a graphics-only control, numerical and restoration checks and RTX evidence. [Datos / Data](integration/rtx-20261217/) |
| Experimental / Experimental | WebGPU dibuja una escena de prueba y calcula un núcleo de partículas. Replica valida paquetes pequeños. Streaming síncrono con cola. / WebGPU draw and compute probes, packet helpers and bounded synchronous sector loading. [Límites / Limits](LIMITATIONS.md) |
| Fuera de garantías / Outside guarantees | Sin servidor público de producción, paridad completa WebGPU, editor, determinismo entre arquitecturas, hidráulica abierta, ingestión no confiable ni compatibilidad Apple certificada. / No public production backend, full WebGPU parity, editor, cross-architecture determinism, open hydraulics, untrusted ingestion or certified Apple support. |

## Hitos orientativos / Proposed milestones

No hay fechas comprometidas. La columna de salida exige pruebas en el árbol candidato. Un hito puede dividirse si una dependencia falla. El detalle de tareas, alternativas y riesgos vive en el [registro técnico](roadmap/MASTER_BACKLOG.md).
No delivery dates are implied. Validate exit criteria on the candidate tree. Split a milestone if its prerequisites fail. The backlog owns the acceptance tests and alternatives.

### 0.1.0-alpha.1 · Origen / Original SDK

- ES · Alcance histórico de #32 en 6d818d0. Paquete privado, raíz y cinco subrutas, Rapier, Stage, ocho demos y seis consumidores. Mantener el [informe original](reports/FINAL_REPORT.md), pruebas y autorías. Trabajo parcial en las 36 fases.
- EN · Preserve the original private build, six entry points, general physics, WebGL stage, demos, consumers and audit. The original report describes the pre-integration state. All 36 workstreams have remaining scope.

### 0.1.0-alpha.2 · Estabilización propuesta / Proposed stabilization

- ES · Revisar la [rama consolidada](integration/INTEGRATION_PLAN.md) en un solo PR. Incluye fibra, Worker, latencia, PWA, reglas, recuperación de recursos, plataformas móviles, GLB, avisos de desarrollo, instalación y medición RTX. Exigir paridad, cuatro controles verdes del último SHA, cero bloqueantes reproducibles, revisión independiente y de propietarios. Revisar la cola macro y controles físicos en persona.
- EN · Review the unified PR once. Check shot parity, save and restore, context recovery, local consumers, reproducible measurements and CI on the current head. Keep macro timing variance visible. The private SDK stays at alpha.1. Start the [separate M1 contribution](integration/M1-FOLLOW-UP.md) from the merged main.

### 0.1.x · Validación de plataformas / Platform validation

- ES · Ejecutar [M2](roadmap/M2.md) y [M5 Pro](roadmap/M5-PRO.md) en ARM64, Safari real, Chrome, Firefox y WebKit. Registrar memoria unificada, presión, DPR, térmica y compatibilidad. Incluir GPU integrada modesta y periféricos físicos. Ampliar a móviles después.
- EN · Reproduce matched scenes and native-display runs on both Macs, integrated graphics and physical controls. Publish support per tested browser, device and quality only. Neither Mac blocks review of the Windows work.

### 0.2.0 · Advanced Rendering

- ES · Tras medir los pases actuales, introducir un grafo de render o pipeline modular. Separar reflejos planares, refracción, SSR viable, SSAO, bloom, tone mapping, sombras, sondas, lightmaps, HDR, materiales, texturas comprimidas e iluminación eficiente. Exigir capturas A/B, presupuesto de memoria y tiempo GPU por pase, calidad escalable y recuperación.
- EN · Start from measured passes. Compare a render graph with explicit composable stages. Gate planar reflection, refraction, optional SSR, SSAO, bloom, tone mapping, shadows, probes, lightmaps, HDR, compressed textures and efficient lighting independently. Require measured overhead, scalable presets and recovery.

### 0.3.0 · World Engine

- ES · Tras fijar propiedad de recursos y formato de datos, probar carga asíncrona, persistencia por sector y mundos extensos. Evaluar origen flotante según error de precisión. Añadir HLOD, impostores, vegetación, terrenos continuos, carreteras, interiores, tráfico, navegación y niveles de simulación de NPC. Exigir recorrido de ida y vuelta reproducible, sin huecos físicos ni crecimiento sostenido.
- EN · Define ownership and data formats before asynchronous streaming, persistent sectors and large worlds. Evaluate floating origin from precision loss. Validate HLOD, impostors, dense vegetation, seamless terrain, roads, interiors, traffic, navigation and NPC simulation tiers on a repeated route.

### 0.4.0 · Physics & Fluids

- ES · Comparar restricciones y cuerpos avanzados, vehículos, personajes, superficies deformables, cloth PBD o XPBD, fibras y campos de interacción. Separar caudal abierto, conservación de momento, flotabilidad, corrientes, sedimentación, erosión, oleaje espectral y GPU opcional. Exigir balances, estabilidad, convergencia y coste frente al solver actual. [Investigación de agua](research/sierra-water-analysis.md).
- EN · Benchmark advanced rigid bodies, constraints, vehicles, controllers, deformable contact, cloth, fibres and fields. Test flow boundaries, momentum, buoyancy, currents, sediment transport, erosion and spectral waves against numerical references. GPU simulation remains optional. Keep water optics in rendering.

### 0.5.0 · IGNITE Studio

- ES · Sobre formatos versionados crear editor de escenas, inspectores de escena, entidad y componente, materiales, depurador físico, catálogo de assets, terreno, prefabs, VFX, iluminación, CLI, plantillas y exportación web. Exigir ciclo editar, guardar, reabrir y compilar fuera del repositorio.
- EN · Build an editor and inspectors over versioned formats. Include materials, assets, physics debugging, terrain, prefabs, VFX, lighting, a CLI, templates and web export. Verify an edit/save/reload/export round trip and exclude editor dependencies from play builds.

### 0.6.0 · Gameplay & Multiplayer

- ES · Extraer sistemas compartidos de gameplay, animación esquelética avanzada, navmeshes y árboles de comportamiento. Añadir servidor autoritativo, replicación, interpolación, predicción, reconciliación, latencia, reconexión, persistencia y seguridad. Exigir recuperación tras pérdida de paquetes, sin confiar en premios del cliente.
- EN · Reuse gameplay systems, skeletal animation, navigation meshes and behavior trees. Validate authority, replication, interpolation, prediction, reconciliation, latency handling, reconnect, persistence and abuse controls under packet loss. Keep scoring on the authority.

### 0.7.0 · WebGPU & Compute

- ES · Generalizar el backend tras definir contratos de dibujo y buffers. Medir compute shaders, storage buffers, partículas, culling, simulación y dibujo indirecto viable. Comparar resultado, coste de transferencia y pérdida de dispositivo con WebGL 2 y CPU.
- EN · Move beyond probes only after defining renderer and buffer contracts. Require documented WebGPU parity, compute, storage buffers, GPU particles, visibility, simulation and viable indirect draws. Restore the WebGL 2 fallback after device loss.

### 0.8.0 · Open World Integration

- ES · Una ciudad original reúne vehículos, NPC, tráfico, streaming, interiores, clima, audio ambiental, ciclo día-noche, navegación y misiones de muestra. Ajustar distancia, memoria y frecuencia de actualización. Exigir recorridos prolongados y regreso a interiores con estado consistente.
- EN · Integrate the world, gameplay and rendering milestones in an original city with vehicles, NPCs, traffic, interiors, weather, ambient sound, day/night, navigation and missions. Gate distance tiers and memory with long return trips.

### 0.9.0 · SDK and Developer Experience

- ES · Candidata a API estable. Completar documentación bilingüe, herramientas, ejemplos, migraciones y compatibilidad. Comparar ESM con paquetes modulares y tipos. Demostrar instalación en otro equipo y ensayo de distribución privada reproducible.
- EN · Freeze a candidate API with translated docs, examples, tooling, templates, migration guides and compatibility tests. Split packages only for demonstrated benefits. Rehearse ESM and declaration distribution on a second machine without publishing.

### 1.0.0 · Primera versión estable / First stable release

- ES · Requiere varios videojuegos independientes con API estable, extensiones externas y migración verificada, matriz de compatibilidad publicada, rendimiento sostenido, automatización sólida, versiones y documentación suficientes, revisión de seguridad y licencias y ningún defecto bloqueante conocido. Una persona autorizada decide publicación y soporte.
- EN · Require multiple independent games, stable APIs, extensions, migration evidence, published compatibility, sustained performance, automated regression coverage, versioning, adequate documentation, security and license review and zero known blockers. Release and support require a separate human decision.

## Mantenimiento / Maintenance

ES · Leer [RESUME](RESUME.md), elegir una tarea desbloqueada, conservar su ID y registrar la prueba que podría invalidar la propuesta. Actualizar progreso y evidencias con el SHA medido, comprobar enlaces y ejecutar la política de contribución antes de subir. No contar un ejemplo como fase cerrada.
EN · Pick an unblocked ID from the resume guide. Record the falsification test, measured SHA, limitations and decision. Update progress and evidence together. Run link and contribution checks before pushing. A working demo alone cannot close a phase.
