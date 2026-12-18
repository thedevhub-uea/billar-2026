# [Sierra Water](https://patch.gg/rehan/sierra-water) · 4584d3ebb20353c463c7cc3392a42e8f3ffd703b

ES · Lectura de git.patch.gg/rehan/sierra-water.git, sin ejecutar ni copiar. LICENSE MIT © 2026 Rehan and Sierra Water contributors. El proyecto distingue arte CC BY 4.0 y mapas Poly Haven CC0. No se importaron recursos.
EN · Static review of official Git source only. MIT code, separate art and map terms. No code or assets imported.

|Código / Code|Observación / Observation|
|---|---|
|src/finite-volume.js:6–117|Float64 depth and velocities on square cells, hydrostatic reconstruction, HLL normal flux, donor shear, opposite mass increments, dry steps, reflective walls or inlet/outlet. Explicit dt limited by CFL 0.84 dx/(sx+sz). Volume budget includes exports.|
|hydro.js:391–501,971–1022, bedload.js:88–126, bed.worker.js|Concentration relaxation and sediment exchange, bounded redistribution, latest state for transport and probes, transferable forecast buffer.|
|kayak.js:192–214|Shared sampled stage + wave + local surface, independent damped pitch, roll and heave. Does not establish full rigid-body buoyancy.|
|sierra.js:29–43,210–229, targets.js:18, flow-map.js:73|Fence polling cancels on loss, draw guard, refraction target restored in finally, texture cleanup. Full recovery not tested.|
|lake-optics.js:1–35, optics.js:4–18|GLSL RGB attenuation, turbidity, refracted sunlight and final Fresnel mix.|

ES · No se verificaron cuantitativamente espuma, estelas, perfiles, adaptación de resolución ni estabilidad global. Para IGNITE se prioriza una malla cerrada con flujo disipativo, sondas compartidas y pruebas de masa. No equivale al modelo fluvial.
EN · Foam, wakes, quality tiers, adaptive resolution and global stability were not quantified. Use a smaller closed grid, dissipative flow, common probes and mass checks. [Shallow water reference](https://www.clawpack.org/riemann_book/html/Shallow_water.html).
