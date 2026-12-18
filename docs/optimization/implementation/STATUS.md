18-12-2026 · [Consolidación / Consolidation](../../ignite/integration/INTEGRATION_PLAN.md) · Una única revisión de codex/ignite-consolidation. #19 y #32 identifican las fuentes originales. Se preservan las pruebas y las limitaciones ópticas, urbanas y de plataforma. / One PR against main, unchanged runtime, original evidence and open platform limits. [Estado vigente / Current status](../../ignite/PROGRESS.md).

17-12-2026 · [Resistencia y familias / Endurance and effects](RTX-20261217.md#resistencia--endurance) · [Límites y criterios / Limits and gates](KNOWN-LIMITATIONS.md). Una hora, 240 ventanas y 30 niveles medidos. Los registros del día 16 se conservan como historial. / One hour, 240 windows and 30 stress points. Earlier entries remain historical.

## Estado actual / Current status

17-12 · 0, 1, 2 y 5 verificados localmente dentro de [los casos RTX](RTX-20261217.md). 3–4 y 6–8 parciales por revisión óptica y calibración. 9–12 parciales por validación de dispositivos, resistencia y revisión independiente. El seguimiento mejora CPU, la cola macro varía. / Local checks for baseline, transfers, solver and view lifecycle. Optical, platform and independent gates remain open.

> **17-12-2026** · [Campaña RTX, límites y comandos / RTX results, limits and commands](RTX-20261217.md). Código medido / Measured code 855eebe. Revisión humana requerida / Human review required.

> 17-12-2026 · Integración de main e20f455 con #19 7c7b821. Ver [plan](../../ignite/integration/INTEGRATION_PLAN.md). Las referencias del 16 son históricas. / See integration plan. Earlier results are historical.

# Estado compartido · 16-12-2026

Estado histórico de la rama codex/full-optimization y del [PR #19](https://github.com/thedevhub-uea/billar-2026/pull/19). Último punto publicado anterior al cierre documental 1a0f81f. [Informe](FINAL-REPORT.md) y [reanudación](RESUME.md).

| Fase | Estado | Evidencia y decisión |
|---|---|---|
| 0 | Referencia local obtenida | [Baseline](PHASE-00-BASELINE.md), ampliada tras el cambio a IGNITE |
| 1 | Validación local | [Transferencias](PHASE-01-TEXTILE-TRANSFERS.md) y hashes completos en [11](PHASE-11-VALIDATION.md). Firefox estable abierto |
| 2A y 2B | Implementadas, revisión de latencia abierta | [Física](PHASE-02-PHYSICS.md). 4c1c934 incluye terminación al restaurar y prueba de respuesta obsoleta |
| 3 y 4 | Parciales | [LOD e híbrido](PHASE-03-04-HYBRID-TEXTILE.md). Falta transición temporal y prioridad por contacto bajo saturación |
| 5 | Recuperación local | [Recursos](PHASE-05-RESOURCE-MANAGEMENT.md). Faltan 100 remontajes y sesiones largas |
| 6 | Experimental | [VFX](PHASE-06-VFX-AND-PARTICLES.md). Seis familias en laboratorio. Falta dirección artística, presupuestos de cobertura e integración de eventos adicionales |
| 7 y 8 | Parciales | [Sombras y calidad](PHASE-07-08-RENDERING-QUALITY.md). Resolución opcional del sandbox. Falta calibración por subsistema y sin timers |
| 9 y 10 | Validación parcial | [Compatibilidad](PHASE-09-10-COMPATIBILITY.md). WebGPU pospuesto. Faltan hardware externo y publicación real |
| 11 | Validación local | [Resultados](PHASE-11-VALIDATION.md), 150 pruebas, build y comparación. Sin certificación multiplataforma |
| 12 | Abierta | [Iteración](PHASE-12-FINAL-OPTIMIZATION.md). Regresión macro en series cortas. Siguiente paso: repetir macro y seguimiento en equipo controlado |

No se ha fusionado la PR ni desplegado. No usar la referencia RTX como porcentaje de mejora.
