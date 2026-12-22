# Procedencia / Provenance

## 2026-12-20 · [Nexus · alpha.3](programs/rendering-multiplayer-performance/DEPENDENCIES.md)

ES · Nexus añade solo ws como dependencia directa de desarrollo. Capturas y escenas propias del proyecto.

EN · Nexus adds only ws as a direct development dependency. Captures and scenes originate in this project.

- [Billiards Reality](../origin/README.md). ES · Se conserva su inventario. Se comparte el generador congruencial de sim/table con el SDK y se mantiene la exportación original. EN · Preserve upstream history. Reuse the existing sim/table LCG and retain its original export.
- [Three.js](https://github.com/mrdoob/three.js) 0.187.0 MIT, existing. [Rapier](https://github.com/dimforge/rapier.js) @dimforge/rapier3d-compat 0.21.0 Apache-2.0, new direct dependency. ES · El SDK y los laboratorios incluyen sus licencias al compilar. EN · The SDK and lab builds copy installed license files. Pin integrity via pnpm-lock.yaml.
- [Sierra Water](research/sierra-water-analysis.md) MIT source reviewed, no code, art or audio imported.
- ES · Geometría, icono SVG, clips, sonidos procedurales y datos de prueba nuevos creados en esta rama para el proyecto. Capturas propias mediante Playwright. No se asigna licencia nueva ni se autoriza publicación externa.
- EN · New procedural geometry, SVG, animation tracks, tones and fixtures authored for this project. Screenshots captured with Playwright. No new project license or external publication. Confirm redistribution rights before extraction.
