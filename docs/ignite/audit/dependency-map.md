# Dependencias / Dependencies

```text
index -> adapters/ignite/sandbox -> ignite/main -> App -> UI, Director, View, Sound, World
                                                 -> effects/{shot-tracker,feedback-overlay}, audio/game-audio
debug -> engine/ports <- adapters/ignite/{game-physics,game-view} -> World, View
ai/worker -> game-physics -> World -> Ball, Cloth, Net, cue, table -> three math
```

ES · 45 módulos TS. El análisis AST de importaciones relativas de IGNITE detectó tres salidas en app.ts. Ningún ciclo de ejecución estático encontrado. UI→App, wear→Globals y Director→Rig son tipos, aunque Director usa una instancia de cámara. ESLint no incluía effects/audio. El analizador no prueba rutas calculadas ni código muerto exportado.
EN · 45 TS modules. Three outward imports escaped ESLint. No static runtime cycle found in the relative graph. UI→App, wear→Globals and Director→Rig import types, though Director operates a camera instance. Computed paths and unused public exports need separate review. `tsc --noEmit --noUnusedLocals --noUnusedParameters` flagged only rules/eight-ball.ts:99 outside IGNITE.
