# IGNITE · Progreso / Progress

Base 5580c530a6e0906f4c7fca6dab4f354a1b59bbb0 · codex/ignite-general-purpose-engine · 2026-12-16.
ES · Orden por dependencias. Cada bloque indica fases, estado, prueba, riesgo y próximo paso. Para obtener SHA y archivos exactos usa `git log --reverse --name-status origin/main..HEAD` y el asunto indicado. Fases sin entrada siguen NOT_STARTED.
EN · Dependency order. Each block gives phases, status, evidence, risk and next step. Resolve commit subjects and paths with the log above. Unlisted phases remain NOT_STARTED.

- 0 PARTIAL · 1 PARTIAL · Record IGNITE baseline and technology decisions · audit/, reports/baseline.*, research/, scripts/ignite-*.mjs. 135/135. CPU only. Tres importaciones del juego, separar efectos antes de extender / Three game imports, isolate feedback before extending. Browser and GPU comparison pending.
- 2 IMPLEMENTED · Inject Pocket Chaos feedback · 5d58f0d baseline. app/main/sandbox, ESLint, package. AST guard and TypeScript. Revalidar visuales / browser parity pending.
- 3, 4, 15, 22 PARTIAL · Add fixed-step runtime · sdk/{runtime,index,entities}, runtime.test. tsc clean, 3/3 tests. Grafos de entidades sin persistencia completa / no full graph persistence. Next physics and browser ownership.
- 5–7 PARTIAL · Integrate Rapier · physics.ts + physics-sdk.test. 6/6 Vitest, tsc. CCD, stack, sensor, snapshot, momentum, capsule, chassis. Validar superficies y mandos / validate handling in demos. Same runtime only.
- 8–9, 12, 14, 16, 19 PARTIAL · Add conservative grid flow · fields/world and fields.test. Dry front originally exhausted budget, fixed subnormal flux. 4/4 incl. 1000 steps. Next connect meshes and probes. A* grid only.
- 10–11, 13, 15, 17–18, 20–21, 23–24 PARTIAL · Build the WebGL stage · graphics, assets, timing, input, platform, webgpu. 3/3 tests (control, clips, packet bounds). Next browser exercise. WebGPU, remote service unverified.
- 25–26, 29, 31, 34 PARTIAL · Ship private ESM build · labs.html, src/labs, tests/browser/labs*, tsconfig.sdk, vite.labs. Chromium SwiftShader 9/9 including Pocket Chaos. City 719 calls, 12.50 fps in short sample. Next split optional physics, batch sectors and compare.
- 17, 26, 29 IN_PROGRESS · Batch static city meshes · graphics, labs, labs.spec. Common chunk gzip 151.50 kB, optional Rapier 1669.29 kB. Context restoration and comparison pending.
- 27–30 PARTIAL · Exercise scaling tiers · e724497 rendered 30/30 on 3 browsers, 141 city draws. Standard samples in reports/browser. Workers 3+3, Django 16. Four moderate dev advisories. Next CPU and longer D3D samples.
- 27–30 PARTIAL · Serve a local lab icon · ce2b4ec CPU hash unchanged, median 40.60 ms. D3D run had 8 console 404 failures, added local icon. Re-run without filtering errors.
- 22, 27, 31, 34 PARTIAL · Extract PhysicsScene · game.ts, labs/lab, examples, scripts, reports. 6 consumer builds without aliases incl. 15-line first scene. 07714c9 D3D11 RTX 3060 Ti 10/10. 60 warmup + 300 sampled, close to refresh cap. Next regression and SDK browser checks.
- 5, 6, 7, 9, 29, 33 PARTIAL · Integrate displaced volume · physics/water/validation. 8 mm offset exposed by test. Replaced per-frame impulse with one-step force and torque, measured 620/1000 kg draft within 5 mm. 9/9. Planar rectangular approximation only. Next resource audit.
- 2, 10, 15, 17, 24, 29–31, 33–34 PARTIAL · Restore studio targets · graphics, timing, WebGPU, table PRNG, package scripts, sdk-probe. pnpm check 160 tests, format clean. D3D 17/17 incl. native WebGPU draw and 137-particle parity. Supersedes unverified backend note. Re-run other browsers.
- 5, 6, 16, 26, 29, 33 PARTIAL · Enable kinematic sensor pairs · extended browser test caught missed checkpoints. Fixed Rapier pair flags. Direct readback differed by 2 total LSB across an HD frame. Require mean error below 0.001 and actual camera change above 1. Next rerun extended suite.
- 27–29, 34 IN_PROGRESS · Profile continuous city travel · tests/browser/labs-profile.spec.ts. tsc + ESLint clean. Short samples are refresh limited. Medir tres radios y cuatro combinaciones con cámara fija / measure three radii and four fixed camera variants.
