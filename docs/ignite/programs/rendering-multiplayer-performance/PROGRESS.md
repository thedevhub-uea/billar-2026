# Registro / Log

INT-001 · VERIFIED · 085f079 · Git, PR, Actions, SDK, ADR, scripts, machine. #34 and #35 included. M1 excluded.
QA-005 · PARTIAL · 085f079 · [A](BASELINE.md). No synchronized GC trace.

EP-038–046 · PARTIAL · Local CPU sweep caught a stack overflow at teardown. Chunked removals let 250k active entities finish. Six tests cover budgets, worker lifetime, LOD and bounds. Static boxes now write instance matrices directly. Rerun scripts/ignite-costs.mjs after SDK build for the committed sample.

MP-022–034 · PARTIAL · Local v1 WebSocket server, independent SDK entries, strict client envelope, rotation, prediction, interpolation and interest radius. 13 tests pass. No account store or distributed rooms. EP CPU raw samples were measured on 9717843.

MP-035 · EXPERIMENTAL · 12 Chaos turns tested in-process. Server isolates tables in Node Workers. MP-037 · 399622f · Burst load reached 128, ECONNREFUSED during simultaneous opening at 256. Preserve partial series, retry in waves of 32.

AR-007–020 · PARTIAL · Optional WebGL graph, HDR targets and spatial effects. Two graph tests pass. Pending visual, fallback and restoration checks in Nexus. MP-037 · Staggered 256 clients completed 180 ticks in six seconds on 3dba762.

EP-049 · PARTIAL · VisualStream tested for cancellation, bounded installation and 100 release cycles. INT-059 · EXPERIMENTAL · Chrome initially reported 1282 during restore and stale deletes on close. Release GPU bindings on loss. Smoke now returns 0 through recovery and teardown. Drive forward axis corrected after timeout.

MP-029–031 · PARTIAL · Tick history, ready gating and grid search pass 15 authority tests. INT-056 · Complete pass sets supply GPU feedback to the adaptive controller. pnpm check passed 260 tests. INT-060 · Nine public starters built after correcting the prediction check to expect the tree-shaken protocol entry.

MP-033, MP-035 · EXPERIMENTAL · Saved second-seat recovery passed with schema rejection. Optional table-aster checkpoint omits session credentials. Replay is a bounded visual resimulation on the server worker. Existing local physics and saves remain unchanged.

AR-009, AR-012 · EXPERIMENTAL · 28ec010 · SH blend and dirty cube capture. QA-066 · 20/20 existing D3D lab tests, 15/15 development and 15/15 production browser tests on the previous build. MP-036 · Share the floor and barrier definitions with authoritative movement. Unit test walked all 16 strips.

### 2026-12-20 · Cierre local / Local review

ES · cb23459 y d125f3c verificaron el límite de destinos, la recuperación de sondas y el cierre de conexiones inválidas. Se corrigieron la intersección del banco y la cámara del vehículo. c25ae30 separó las pruebas de consumidores estáticos y de red. El host de Nexus bloquea WASM bajo su CSP, por lo que la física usa su servidor estático previsto. Tras completar la caché de ws, las nueve instalaciones aisladas pasaron offline. También pasaron las siete anteriores y 60 pruebas en tres navegadores. Véanse [estado de las 76 fases](PLAN.md), [costes y regresiones](BENCHMARKS.md) y [continuación](RESUME.md).

EN · cb23459 and d125f3c verified target limits, probe recovery and invalid connection closure. Fixed bench clipping and vehicle camera. c25ae30 separates static and network consumer tests. Nexus CSP blocks WASM so the standalone physics example uses its intended static host. After priming the missing ws tarball, nine offline isolated builds passed alongside the seven originals and 60 browser tests across three engines. See phase ledger, regressions and resume instructions above.

EP-044, EP-047 · 9147fc8 · ES · Se añaden consultas de oclusión y atlas BC1 con alternativa RGBA8. Las pruebas en tres navegadores exponen el coste adicional de CPU. Se mantiene la activación explícita. INT-075 · [PR 36](https://github.com/thedevhub-uea/billar-2026/pull/36) abierta desde S-Santiago, con revisiones solicitadas a HectorLopGar-Dev y Jmolina24.

EN · Added optional occlusion queries and BC1 atlases with RGBA fallback. Three browser runs showed higher CPU cost. Keep opt-in. S-Santiago opened draft PR 36 and requested both owner and cross-group reviews.
