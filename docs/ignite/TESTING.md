# Verificación / Verification

ES · En esta revisión prepare:labs incluye una séptima escena visual de control. Ejecutar pnpm test:consumers desde la raíz tras generar plantillas. Si la caché está incompleta, prepararla una vez con pnpm test:consumers --prime-cache y repetir sin opción. El ensayo instala cada ejemplo fuera del repositorio, compila y permite solo HTTP local al navegador.

EN · Six independent physical consumers and one render-only control. The default installation test requires a primed pnpm store, creates fresh temporary projects and removes its own temporary directories. The project still needs a local server for ESM. See [reproduction](integration/PROTOCOL.md).

```sh
pnpm install --frozen-lockfile
pnpm check
pnpm format:check
pnpm coverage
pnpm prepare:labs
pnpm exec playwright install chromium firefox webkit
pnpm test:labs
pnpm test:browser
pnpm test:browser:production
pnpm bench:ignite
```

ES · prepare:labs construye el SDK, seis proyectos, la sonda de validación, las demos y una copia de Pocket Chaos en .ignite. test:labs sirve ese directorio en 127.0.0.1:4189. Comprueba carga, llamadas, entrada, cambio de tamaño, restauración, GLB, integración de partículas y consumidores. Si falta WebGL revisa los saltos de prueba. Capturas en output/playwright. Las pruebas de worker usan otros puertos. Ejecutar por separado.
EN · Prepare the local outputs before Playwright. Test files serve the built artifacts on subpaths, exercise controls and check renderer calls. Inspect skips when WebGL is unavailable. The instrumentation uses test URLs only. Screenshots are evidence for inspection. No cross-driver pixel equivalence, physical phone coverage or soak certification.

ES · Pruebas numéricas en tests/ignite. El SHA del saque compara eventos y estado completos del caso club/duel. Tolerancia de caída 5 cm a medio segundo, apoyos 5 cm, momento 0,005 kg·m/s, calado 5 mm y volumen 5×10⁻¹¹ m³. Las tolerancias de contacto admiten penetración y discretización. El volumen se suma en Float64. Cambiar una referencia exige explicar la diferencia física.
EN · The shot digest covers the entire representative result. Contact and free fall tests allow finite integration and stabilization error, hydrostatic draft allows 5 mm and closed-volume tests use tight Float64 tolerances. Investigate differences before updating expectations.

```powershell
python -B -m unittest discover -s scripts
python -B scripts/contributions.py origin/main
Push-Location backend
$env:DJANGO_DEBUG='true'
python -B manage.py test
Pop-Location
```

ES · [Perfiles](BENCHMARKS.md) describe la prueba adicional de 60 s, tamaños urbanos y medición de GPU. La comparación visual desplaza la cámara de materiales 1 m y la devuelve a su posición con la escena congelada. Lee RGBA completo. Exige una variación media de más de 1 unidad al desplazarla y menos de 0,001 al volver.
EN · See the extended profiling command for the 60 s route. The visual test compares every RGBA byte after a camera round trip. It catches blank and inconsistent frames. A stable incorrect render across commits still needs separate reference images.
