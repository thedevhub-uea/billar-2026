# Pruebas y revisiones / Tests and revisions

ES · Letras de [PLAN](PLAN.md). Cada SHA es el de la ejecución indicada. El código de los bancos posteriores también está en la rama. No extrapolar un ensayo antiguo al último commit. Repetir las comprobaciones obligatorias sobre la punta y consultar Actions de la PR.
EN · Keys used by the plan. Each revision identifies the measured run. Later harnesses also live on this branch. Older measurements describe their own revisions. Check the actual PR head in Actions.

| Key | SHA | Prueba y resultado / Test and result |
| --- | --- | --- |
| A | 085f079 | [Baseline](BASELINE.md) · main #35, Pocket Chaos, ocho demos / eight demos |
| B | 085f079, cb23459 | [A→E→E→A](evidence/frames.csv), mismo banco / same harness |
| C | 9717843 | [Node CPU](evidence/cpu.json), 12 muestras / samples |
| U | 085f079, 54c4024 | [Ciudad / City](BENCHMARKS.md), 15 + 30 + 15 min, picos abiertos / spikes remain |
| H | 399622f, 3dba762 | [Servidor / Host](evidence/server.csv), ráfaga fallida, olas, 60 min / burst failure, waves, hour |
| N | 5260a97, cc508cd, c25ae30 | Vitest authority, adapter, history, schema. RTT 0/25/50/100/150/200/300 ms, jitter ordenado, base perdida, repetición, giro de ticket / ordered jitter, missing delta base, replay, ticket rotation |
| S | cb23459, d125f3c | host-test, origen, tamaño, binario, inactividad, cuota y JSON rechazados / rejected origin, size, binary, idle, quota and invalid JSON. [Audit](SECURITY.md) |
| K | 54c4024 | Aster smoke, WebGL2, restore. [Chromium](evidence/chromium-smoke.json) 160 SwiftShader 1.85 FPS, [Firefox](evidence/firefox-smoke.json) 162 ≈144, [Edge](evidence/msedge-smoke.json) 160 ≈144, [WebKit](evidence/webkit-smoke.json) 27.2 ≈48. Solo Edge con tiempos GPU en este grupo / GPU timers only on Edge here |
| M | cb23459 | [Chrome 159](evidence/chrome-matrix.json) 7 tamaños y presets / 7 combinations, DPR 1 |
| F | cb23459 | [Aislamiento / Isolation](evidence/chrome-effects.json) 15 configuraciones / settings |
| R | d125f3c | [Visual](evidence/chrome-visual.json) 8 pares, restauración y límite / 8 pairs, recovery and budget |
| L | d125f3c | [Luces / Lights](evidence/chrome-lights.json), 11 escalones / steps |
| W | d125f3c | [Dos clientes / Two clients](evidence/chrome-network.json), seis escenarios con reanudación / six scenarios with resume |
| T | c25ae30 | Vitest performance, rendering, streaming and course. 100 ciclos de liberación / release cycles |
| I | cb23459, c25ae30 | [7 anteriores](evidence/isolated.json) + [9 nuevos](evidence/starters-isolated.json) con instalación aislada offline / independent offline builds |
| Q | 9147fc8 | [WebGL2](BENCHMARKS.md) · Chrome, Firefox, WebKit y tres pruebas unitarias / three unit tests |
| G | cb23459, d125f3c, c25ae30 | 263 Vitest, 16 Django, 15 + 15 Pocket Chaos, 20 Chromium D3D11, 60 Chromium/Firefox/WebKit. CI y gobernanza de la punta en la PR / head checks in PR |

## Reproducción / Reproduction

```sh
pnpm install --frozen-lockfile
pnpm check
pnpm format:check
pnpm coverage
pnpm build --outDir .ignite/rmp-prod
pnpm build:worker-test
pnpm test:browser
pnpm test:browser:production
pnpm prepare:labs
pnpm test:labs
pnpm test:consumers
pnpm starters
pnpm test:starters
pnpm build:nexus
node scripts/ignite-host-test.mjs
node scripts/ignite-gpu-test.mjs chrome
node scripts/ignite-gpu-test.mjs firefox
node scripts/ignite-gpu-test.mjs webkit
node scripts/ignite-costs.mjs .ignite/costs.json
node scripts/ignite-frames.mjs chrome demos .ignite/retest
node scripts/club-bench.mjs retest
node scripts/ignite-travel.mjs chrome 900 1920 medium .ignite/retest
node scripts/ignite-load.mjs .ignite/waves.json 6 32,64,128,256 30
node scripts/ignite-load.mjs .ignite/hour.json 3600 32 30
node scripts/ignite-nexus-test.mjs chrome visual output/playwright/retest
node scripts/ignite-nexus-test.mjs chrome effects output/playwright/retest
node scripts/ignite-nexus-test.mjs chrome lights output/playwright/retest
node scripts/ignite-nexus-test.mjs chrome matrix output/playwright/retest
node scripts/ignite-nexus-test.mjs chrome network output/playwright/retest
pnpm audit
pnpm audit --prod
```

ES · Con Playwright instalado, para compatibilidad usa la suite smoke y sustituye chrome por chromium, msedge, firefox o webkit. En PowerShell define $env:IGNITE_D3D='1' para D3D11 en Windows y $env:IGNITE_REPORT_DIR='.ignite/retest' si activas IGNITE_REPORT. Para la traza usa IGNITE_TRACE=1, 1800 segundos y otro directorio. La instalación aislada necesita la caché de pnpm. Si falta un paquete, ejecuta la prueba con --prime-cache y repítela sin esa opción. Para reproducir la ráfaga original usa su SHA.

EN · With Playwright installed, use smoke and replace chrome with the desired channel. Set IGNITE_D3D=1 for Windows D3D11 and direct IGNITE_REPORT_DIR to a fresh local path if enabling reports. Trace uses IGNITE_TRACE=1, 1800 seconds and a separate output directory. Populate missing isolated package tarballs using --prime-cache, then rerun offline. Reproduce the original burst on its own commit.

ES · Los perfiles de compatibilidad antiguos usan ventanas acumuladas. Las series posteriores limpian el Profiler tras calentar. Los tiempos de GPU se reciben de forma asíncrona. Las etiquetas de procesador WebKit/Firefox pueden estar enmascaradas. Solo se ensayó el equipo de [BASELINE](BASELINE.md).
EN · Early smoke profiles use rolling windows. Later suites clear samples after warmup. GPU results arrive asynchronously. Firefox/WebKit adapter labels can be masked. Only the Windows baseline machine was tested. Safari, MacBook Air M2 and MacBook Pro M5 Pro are NOT_TESTED. M1 remains separate.
