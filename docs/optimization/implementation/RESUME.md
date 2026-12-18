18-12-2026 · [PR unificado / Unified review](../../ignite/integration/INTEGRATION_PLAN.md) · [Mapa / Commit map](../../ignite/integration/commit-map.csv) · [Continuación M1 / M1 handoff](../../ignite/integration/M1-FOLLOW-UP.md). El cambio de identidad no requiere volver a medir una hora. / No need to rerun an hour for metadata changes alone.

17-12-2026 · [Resistencia y familias / Endurance and effects](RTX-20261217.md#resistencia--endurance) · [Límites y criterios / Limits and gates](KNOWN-LIMITATIONS.md). Una hora, 240 ventanas y 30 niveles medidos. Los registros del día 16 se conservan como historial. / One hour, 240 windows and 30 stress points. Earlier entries remain historical.

> **17-12-2026** · [Campaña RTX, límites y comandos / RTX results, limits and commands](RTX-20261217.md). Código medido / Measured code 855eebe. Revisión humana requerida / Human review required.

> 17-12-2026 · Integración de main e20f455 con #19 7c7b821. Ver [plan](../../ignite/integration/INTEGRATION_PLAN.md). Las referencias del 16 son históricas. / See integration plan. Earlier results are historical.

# Continuación del trabajo de #19 en el PR unificado

El trabajo de codex/full-optimization se conserva en 3846b0b, incluido en 8805503. Continuar en codex/ignite-consolidation con el [procedimiento vigente](../../ignite/RESUME.md). El mapa enlaza los SHA antiguos con los reconstruidos. El cambio de identidad conserva el árbol medido. / Continue from the unified branch. Historical recordings retain their source identifiers.

```sh
git fetch origin
git status --short --branch
git log -1 --oneline
gh pr list --state all --head codex/ignite-consolidation --json number,state,headRefOid,mergeCommit
pnpm check
pnpm format:check
pnpm build --outDir node_modules/.validation-build
node docs/optimization/lab/verify.mjs
node docs/optimization/implementation/verify-results.mjs
```

Leer AGENTS.md y CONTRIBUTING.md. En el equipo inicial quedaron .claude y PixelArt sin seguimiento y fuera de los commits. No añadirlas. El árbol de auditoría usaba src/reality. Hoy el motor es src/ignite y los adaptadores son src/adapters/ignite. La prueba pareada resuelve el árbol original directamente en Git.

Fase 12 abierta. Seguir [preparación externa](CROSS-HARDWARE-VALIDATION.md), después ejecutar en carpetas nuevas:

```sh
node docs/optimization/implementation/paired.mjs macro-bc chrome 1280 'macro,follow,contact' BC
node docs/optimization/implementation/paired.mjs macro-cb chrome 1280 'macro,follow,contact' CB
```

Comparar colas P95/P99, frecuencias, temperatura y latencia hasta primer movimiento. Si persiste la regresión, aislar primero sombras y caché de geometría con iguales parámetros, sin reducir tramos macro. Usar el PR unificado para la revisión. Registrar los nuevos JSON por equipo y actualizar [STATUS](STATUS.md). Revisar los demás puntos abiertos antes de proponer integración.
