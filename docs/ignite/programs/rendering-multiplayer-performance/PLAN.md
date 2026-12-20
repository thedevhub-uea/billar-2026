# Programa / Programme · 2026-12-19
ES · Congelar el árbol 085f079 antes de modificar el SDK. Instrumentar, comparar la misma carga y después integrar por subrutas opcionales. Verificar autoridad antes del navegador. Mantener locales los servidores y el duelo.
EN · Freeze 085f079 before SDK work. Profile and compare equal workloads. Integrate optional entry points. Test authority before visual clients. Keep servers and duels on loopback.

## Matriz de fases / Phase ledger

ES · La dependencia es el prerrequisito principal. La columna de salida indica el criterio que se verificó o el trabajo que falta. Las letras de prueba remiten al comando, artefacto y SHA de [TEST_MATRIX](TEST_MATRIX.md). En NOT_STARTED la referencia identifica la revisión inspeccionada y la carencia. Las fases 74–76 se congelan antes de subir. El estado posterior consta en la PR y en sus comprobaciones.

EN · Each row names its primary prerequisite, implementation and verified or remaining exit condition. Test letters resolve to commands, evidence and revisions in the linked matrix. NOT_STARTED references identify the inspected gap. Rows 74–76 capture pre-push status. The PR and checks track subsequent changes.

| ID | Objetivo / Goal | Estado / State | Dep. | Implementación / Implementation | Prueba / Test | Salida o límite / Exit or limit |
| --- | --- | --- | --- | --- | --- | --- |
| INT-001 | Auditoría inicial obligatoria / Baseline audit | VERIFIED | — | main #35, ramas y CI / branches and CI | A | Confirmar base / verify merge base |
| INT-002 | Gobernanza, Git y autorías / Governance | VERIFIED | INT-001 | Noreply y registros / noreply and records | G | Revisar identidades / audit identities |
| INT-003 | Autonomía y límites operativos / Boundaries | VERIFIED | INT-001 | Loopback, sin publicación / no release | G | Conservar aislamiento / preserve isolation |
| INT-004 | Plan de ejecución persistente / Execution ledger | VERIFIED | INT-001 | Plan y pruebas / plan and tests | G | 76 filas / rows |
| QA-005 | Baseline reproducible / Reproducible baseline | PARTIAL | INT-001 | Demos, duelo y ciudad / demos, duel and city | A | Falta GC correlacionado / correlate GC |
| INT-006 | Arquitectura general / Architecture | VERIFIED | QA-005 | Subrutas y ADR / entries and ADRs | G | Sin ciclos / acyclic modules |
| AR-007 | Pipeline gráfico modular y Render Graph / Render graph | PARTIAL | INT-006 | DAG, alias y límite / aliasing and cap | R | Falta historial temporal / add temporal history |
| AR-008 | Iluminación avanzada / Lighting | PARTIAL | AR-007 | Sol, focos, 1–32 luces / sun, spots, lights | L | Falta agrupación espacial / cluster lights |
| AR-009 | Iluminación indirecta y global / Indirect lighting | EXPERIMENTAL | AR-008 | SH interpolados / blended SH | R | Validar horneado espacial / validate spatial baking |
| AR-010 | Sistema avanzado de sombras / Shadows | PARTIAL | AR-008 | PCF en caché / cached PCF | R | Faltan cascadas / add cascades |
| AR-011 | Materiales PBR avanzados / Materials | PARTIAL | AR-007 | Diez superficies / ten surfaces | R | Validar mapas y coste / test mapped variants |
| AR-012 | Reflejos y refracción / Reflections | EXPERIMENTAL | AR-011 | Plano, cubo, SSR y transmisión / plane, cube, SSR, transmission | R | Falta rugosidad en SSR / roughness-aware SSR |
| AR-013 | Ambient occlusion / Occlusion | EXPERIMENTAL | AR-007 | AO de profundidad y filtro / depth AO and filter | F | Validar halos en movimiento / test moving halos |
| AR-014 | HDR y gestión del color / HDR | PARTIAL | AR-007 | FP16, LDR y curvas / FP16, LDR and curves | F | Validar precisión de pantalla / verify display precision |
| AR-015 | Posprocesado avanzado / Post FX | PARTIAL | AR-014 | Once efectos / eleven effects | F | Medir movimiento y cortes / measure motion and cuts |
| AR-016 | Antialiasing y reconstrucción temporal / Anti-aliasing | PARTIAL | AR-015 | FXAA y MSAA directo / FXAA and direct MSAA | F | Faltan vectores y TAA / add velocity and TAA |
| AR-017 | Atmósfera y efectos volumétricos / Atmosphere | EXPERIMENTAL | AR-014 | Niebla integrada / integrated height fog | F | Falta dispersión local / local scattering |
| AR-018 | Transparencias y decals / Transparency | PARTIAL | AR-011 | Cristal y letreros / glass and signage | R | Faltan OIT y decals / add OIT and decals |
| AR-019 | Pipeline de shaders / Shaders | PARTIAL | AR-007 | Caché por pasada / per-pass cache | R | Falta precalentamiento / warm variants |
| AR-020 | Presets gráficos / Presets | PARTIAL | AR-015 | Seis perfiles y ajustes / six profiles and controls | M | Persistir personalizados / save custom settings |
| AR-021 | Demos de Advanced Rendering / Rendering labs | PARTIAL | AR-020 | Ocho vistas / eight views | R | Revisión artística / artistic review |
| MP-022 | Arquitectura de red / Network architecture | VERIFIED | INT-006 | Autoridad separada / separate authority | N | Arrancar sin Three / boot without Three |
| MP-023 | Servidor autoritativo / Server | PARTIAL | MP-022 | Bucle fijo / fixed loop | H | Probar aislamiento entre procesos / test process isolation |
| MP-024 | Protocolo de comunicación / Protocol | PARTIAL | MP-022 | v1 JSON tipado / typed JSON | N | Faltan migraciones de red / wire migrations |
| MP-025 | Replicación de entidades / Replication | PARTIAL | MP-024 | Altas, bajas, deltas / spawn, remove, delta | N | Faltan componentes arbitrarios / arbitrary components |
| MP-026 | Relojes y sincronización temporal / Synchronization | PARTIAL | MP-024 | Ping y desfase / ping and offset | N | Deriva a largo plazo / long-term drift |
| MP-027 | Interpolación y extrapolación / Interpolation | PARTIAL | MP-025 | 32 cuadros y extrapolación limitada / bounded history | N | Medir suavidad remota / measure remote smoothness |
| MP-028 | Client-side prediction / Prediction | PARTIAL | MP-025 | Confirmación y repetición / ack and replay | N | Suavizar correcciones / smooth corrections |
| MP-029 | Compensación de latencia / Lag compensation | EXPERIMENTAL | MP-026 | Historial consultable / queryable history | N | Integrar acciones con retroceso / integrate rewind actions |
| MP-030 | Interest Management / Interest | PARTIAL | MP-025 | Radio, margen y rejilla / radius, margin, grid | N | Priorizar por presupuesto / prioritize by budget |
| MP-031 | Salas y matchmaking / Rooms | PARTIAL | MP-023 | Privadas, públicas y auto / private, public and auto | N | Falta cola justa / fair queue |
| MP-032 | Reconexión y recuperación / Reconnect | PARTIAL | MP-031 | Ticket rotativo / rotating ticket | W | Probar caída prolongada / prolonged outage |
| MP-033 | Persistencia / Persistence | EXPERIMENTAL | MP-032 | Checkpoint validado / validated checkpoint | N | Falta identidad persistente / durable identity |
| SEC-034 | Seguridad multijugador / Security | PARTIAL | MP-024 | Origen y cuotas / origin and quotas | S | Auditar autenticación / identity audit |
| MP-035 | Integración multijugador con Pocket Chaos / Pocket Chaos Online | EXPERIMENTAL | MP-023 | Duelo a dos / two-seat duel | W | Paridad de interfaz / full UI parity |
| MP-036 | Demos multijugador / Network demos | EXPERIMENTAL | MP-031 | Seis salas / six modes | W | Ampliar escenarios / expand gameplay |
| MP-037 | Pruebas de red / Adverse networks | PARTIAL | SEC-034 | RTT simulado, ráfagas / synthetic delay, bursts | H | Falta WAN real / real WAN |
| EP-038 | Profiler integrado / Profiler | PARTIAL | INT-006 | Ventanas, GPU, CSV y JSON / windows and export | C | Falta traza GC / add GC trace |
| EP-039 | Optimización del Runtime y ECS / Runtime and ECS | PARTIAL | EP-038 | Retirada por lotes / chunked teardown | C | 250k fuera de presupuesto / over budget |
| EP-040 | Worker Pool / Worker pool | PARTIAL | EP-038 | Cancelación y límites / cancellation and bounds | T | Medir justicia / fairness tests |
| EP-041 | SharedArrayBuffer y comunicación eficiente / Efficient messaging | PARTIAL | EP-040 | Transferibles / transfer lists | T | SAB sin implementar / SAB absent |
| EP-042 | Gestión avanzada de memoria / Memory | PARTIAL | EP-038 | Liberación acotada / bounded disposal | U | Falta VRAM real / measure VRAM |
| EP-043 | Frustum culling y estructuras espaciales / Spatial culling | PARTIAL | EP-038 | Frustum existente, sectores / existing frustum and cells | U | Falta jerarquía / add hierarchy |
| EP-044 | Occlusion culling / Occlusion culling | NOT_STARTED | EP-043 | Sin consultas nuevas / no new queries | U | Validar coste y falsos negativos / test cost and misses |
| EP-045 | Batching e instancing / Batching | PARTIAL | EP-038 | Matrices directas / direct matrices | C | Medir cargas mixtas / test mixed meshes |
| EP-046 | LOD, HLOD e impostores / LOD | PARTIAL | EP-043 | Umbral con histéresis / hysteresis threshold | T | Faltan HLOD e impostores / add HLOD and impostors |
| EP-047 | Texturas y compresión / Texture compression | NOT_STARTED | INT-006 | Texturas actuales / existing textures | G | Falta KTX2 / evaluate KTX2 |
| EP-048 | Pipeline de assets / Assets | PARTIAL | EP-047 | GLB existente / existing GLB path | G | Faltan compresores / evaluate Meshopt and Draco |
| EP-049 | Streaming asíncrono / Streaming | PARTIAL | EP-040 | Preparación asíncrona / async preparation | U | Ampliar a colisiones / extend to collision |
| EP-050 | Optimización del tamaño del SDK / SDK footprint | PARTIAL | INT-006 | Peers opcionales / optional peers | I | Reducir aumento gzip / address gzip growth |
| EP-051 | Optimización de VFX / VFX | PARTIAL | EP-038 | Partículas acotadas / bounded particles | C | Medir overdraw / measure overdraw |
| EP-052 | Calidad adaptativa avanzada / Adaptive quality | PARTIAL | EP-038 | Histéresis y bloqueo / hysteresis and locks | T | Probar oscilaciones reales / test live oscillation |
| EP-053 | Presupuestos automáticos / Budgets | PARTIAL | EP-052 | Límites y excesos / limits and overruns | F | Falta umbral CI / CI thresholds |
| EP-054 | Optimización de red y servidor / Network costs | PARTIAL | MP-025 | Deltas y caché / delta and cache | H | Reducir tráfico / reduce traffic |
| EP-055 | Preparación para WebGPU / WebGPU | PARTIAL | AR-007 | Sonda previa / existing probe | G | Falta backend del grafo / graph backend |
| INT-056 | Integración Rendering + Performance / Graphics integration | PARTIAL | EP-052 | Telemetría por pasada / per-pass timings | M | Medir sostenido / sustained trials |
| INT-057 | Integración Multiplayer + Performance / Network integration | PARTIAL | EP-054 | RTT, tráfico y cola / RTT, traffic and queue | W | Falta perfil por sala / per-room profile |
| INT-058 | Integración Rendering + Multiplayer / Visual replication | PARTIAL | MP-035 | Avatares y repetición / avatars and replay | W | Ampliar eventos / add events |
| INT-059 | IGNITE Showcase / Showcase | EXPERIMENTAL | INT-058 | Aster local y en red / local and online | R | Validar recorrido largo / long tour |
| INT-060 | Developer Experience / Developer experience | PARTIAL | INT-006 | Nueve ejemplos / nine starters | I | Revisar DX externa / external DX review |
| QA-061 | Matriz de hardware / Hardware | VERIFIED | QA-005 | Windows y RTX detectados / detected | A | Apple NOT_TESTED |
| QA-062 | Matriz de resolución y calidad / Quality matrix | PARTIAL | AR-020 | Cuatro tamaños / four sizes | M | Ampliar escenas / more scenes |
| QA-063 | Objetivos de rendimiento / Frame targets | PARTIAL | QA-062 | Muestras cortas / short samples | M | Medir FPS sostenidos / sustained FPS |
| QA-064 | Benchmarks comparativos / Comparisons | PARTIAL | QA-005 | A→E y E→A / both orders | B | Aislar frecuencias / clock isolation |
| QA-065 | Pruebas de resistencia / Endurance | PARTIAL | MP-037 | 15, 30, 60 min locales / local campaigns | H | Falta Nexus largo / long Nexus run |
| QA-066 | Pruebas de regresión / Regression | PARTIAL | INT-060 | Juego, demos y SDK / game, demos and SDK | G | Repetir tras cambios / rerun after changes |
| QA-067 | Validación visual / Visual validation | PARTIAL | AR-021 | Cámaras fijas / fixed cameras | R | Revisión humana / human review |
| QA-068 | Compatibilidad / Compatibility | PARTIAL | QA-061 | Cinco navegadores / five browsers | K | Safari NOT_TESTED |
| SEC-069 | Auditoría de seguridad y dependencias / Dependency review | PARTIAL | SEC-034 | Auditorías y CSP / audits and CSP | S | Revisión independiente / independent review |
| INT-070 | Documentación técnica / Documentation | PARTIAL | INT-059 | Contratos y ADR / contracts and ADRs | G | Revisión bilingüe / bilingual review |
| INT-071 | Actualización del roadmap / Roadmap | VERIFIED | INT-070 | 36 fases preservadas / phases retained | G | Mantener salidas / keep exit gates |
| INT-072 | Versionado / Versioning | VERIFIED | INT-006 | SDK privado alpha.3 / private SDK | I | Sin publicación / no release |
| QA-073 | Auditoría adversarial / Adversarial review | PARTIAL | SEC-069 | Límites y recuperación / bounds and recovery | S | Revisión de riesgos / risk review |
| QA-074 | GitHub Actions / CI | PARTIAL | QA-066 | Comandos locales / local checks | G | Verificar SHA en Actions / verify head in Actions |
| INT-075 | Pull request / Draft PR | PARTIAL | QA-074 | Rama aislada / isolated branch | G | Ver estado y revisores / see PR and reviewers |
| INT-076 | Informe final / Report | PARTIAL | INT-075 | Resultados y límites / results and limits | G | Incorporar revisión / incorporate review |
