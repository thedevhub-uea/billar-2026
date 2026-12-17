17-12-2026 · [Resistencia y familias / Endurance and effects](RTX-20261217.md#resistencia--endurance) · [Límites y criterios / Limits and gates](KNOWN-LIMITATIONS.md). Una hora, 240 ventanas y 30 niveles medidos. Los registros del día 16 se conservan como historial. / One hour, 240 windows and 30 stress points. Earlier entries remain historical.

> **17-12-2026** · [Campaña RTX, límites y comandos / RTX results, limits and commands](RTX-20261217.md). Código medido / Measured code 855eebe. Revisión humana requerida / Human review required.

> 17-12-2026 · Integración de main e20f455 con #19 7c7b821. Ver [plan](../../ignite/integration/INTEGRATION_PLAN.md). Las referencias del 16 son históricas. / See integration plan. Earlier results are historical.

# Continuación de la PR #19

Trabajo en codex/full-optimization, base publicada de auditoría 29b535c, main 10f11dc incorporada en 0e4553f. Último código de partida 4c1c934, última galería y evidencia 1a0f81f publicadas. El commit que contiene esta ficha actualiza documentación. Consultar el SHA exacto y la CI con los comandos siguientes antes de editar.

```sh
git fetch origin
git status --short --branch
git log -1 --oneline
git ls-remote origin refs/heads/codex/full-optimization
gh pr checks 19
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

Comparar colas P95/P99, frecuencias, temperatura y latencia hasta primer movimiento. Si persiste la regresión, aislar primero sombras y caché de geometría con iguales parámetros, sin reducir tramos macro. Mantener el borrador. Registrar los nuevos JSON por equipo y actualizar [STATUS](STATUS.md). Revisar los demás puntos abiertos antes de proponer integración.
