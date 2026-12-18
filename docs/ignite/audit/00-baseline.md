# 2026-12-16 · 5580c530a6e0906f4c7fca6dab4f354a1b59bbb0

ES · Main local 9412be0 tenía notas editadas, bajas en dist y archivos sin seguimiento. Se conserva en su ubicación. Worktree desde origin/main tras #30. El PR abierto [19](https://github.com/thedevhub-uea/billar-2026/pull/19) (7c7b821) añade worker de tiros, sombras, resolución, fibras, celebraciones y mediciones. Incluye la auditoría 29b535c. No se integra. Revisar solapes en app, adaptador y notas. feature/tarea-3 (dcf97c1) tiene trabajo de CPU divergente. grupo-5 ya integrado.
EN · Local main had edits, deletions and untracked files. Kept in place. Separate checkout after #30. Open PR 19 includes the graphics audit, shot worker, shadow reuse, adaptive scaling, textile changes, VFX and measurements. Check app, adapter and notes at merge time. Divergent AI branch excluded. Group 5 merged.

pnpm 10.0.0 install --frozen-lockfile · Node 24.14.0 · TS 6 strict · Vite 8 · Three 0.187 · Vitest 5 · Playwright 1.66.
`pnpm test` 19 files, 135 passed, 5.93 s. `node scripts/ignite-bench.mjs baseline` [CPU](../reports/baseline.md) · [samples](../reports/baseline.json). Fixed club/duel, angle 0, power 0.8, zero spin. No GPU or FPS inference. CI covers V8, build, Django, contributions and gitleaks. Baseline has browser worker tests but no cross-browser rendered demo gate. No existing paired bench in main.
