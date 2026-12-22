# A · 085f079165efadb04258466877e0cd2e369b4ae4

ES · Árbol limpio de #35, posterior a #33 y #34. Ningún PR abierto al consultar GitHub. CI de main 50504434343 correcta. Las ramas independientes y los dos worktrees RTX permanecen intactos. Sin integrar el trabajo M1.
EN · Clean #35 tree includes #34 and #33. No open PRs at initial audit. Main CI 50504434343 passed. Existing branches, both detached RTX checkouts and the separate M1 work remain untouched.

Windows 11 Pro Insider 10.0.26340 · i7-10700K · 33420196 KiB visible · RTX 3060 Ti · 32.0.16.1088 · ANGLE D3D11 WebGL2 · Node 24.14.0 · pnpm 10.0.0 · Three 0.187.0 · Rapier compat 0.21.0.
Windows WMI 1920×1080 at 60 Hz. Chrome headless rAF ≈144 Hz. Brave, OneDrive, Defender and Claude present. No controlled thermal isolation.

```sh
pnpm install --frozen-lockfile
pnpm prepare:labs
pnpm build:worker-test
node scripts/ignite-frames.mjs chrome demos .ignite/rmp-base
node scripts/club-bench.mjs rmp-base
```

ES · 60 cuadros de calentamiento y 180 muestras por demo Medium, DPR 1. Un avance fijo por presentación. El tiempo CPU incluye simulación y envío. GPU por consultas válidas. Las pruebas del duelo miden 3,6 s de reproducción a 720p tras el disparo, no latencia física de pantalla. Heap solo JS. [Histórico del PR 33](../../integration/FINAL_INTEGRATION_REPORT.md).
EN · Medium demos use DPR 1, 60 warmup and 180 measured frames, one fixed advance per presentation. CPU includes simulation and submission. GPU is queried independently. The 720p duel measures 3.6 s of playback after shooting. Worker turnaround excludes display latency. Heap covers JS only. No synchronized GC trace in this baseline.
