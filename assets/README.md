# Recursos fuente / Source assets

## Español

Esta carpeta guarda los **archivos fuente editables** del grupo 7 (arte, sonido y efectos). Lo que carga el juego va en `public/` (o en `src/assets/` si lo importa Vite).

| Carpeta | Contenido | Ejemplos |
|---|---|---|
| `balls/` | Fuentes de las texturas de las bolas (SVG, capas, scripts) | `ball-08.svg`, `special-ghost.svg` |
| `icons/` | Fuentes SVG de amuletos, cartas, jefes, monedas y rarezas | `amulet-clover.svg`, `boss-banker.svg` |
| `sounds/` | Sonidos originales sin comprimir o proyectos de audio | `pocket-hit.wav` |
| `music/` | Pistas, stems y proyectos de música | `shop-loop.wav` |
| `effects/` | Atlas y texturas de partículas | `confetti-atlas.png` |

Reglas:

1. Nombres en inglés y kebab-case: `ball-08.png`, `pocket-hit.ogg`.
2. **Registra cada archivo en [`licenses.json`](licenses.json) en el mismo commit en que lo añades**, también en `public/` y `src/assets/`. El test `tests/assets/asset-manifest.test.ts` falla si falta alguno.
3. Solo licencias de la lista permitida (CC0-1.0, CC-BY-3.0, CC-BY-4.0, OFL-1.1, MIT, Apache-2.0 u obra propia `LicenseRef-OwnWork`). Nada con cláusulas NC o ND.
4. `obtained` es la fecha en que el archivo entró al proyecto (descarga o creación).
5. `status: "pending"` solo para archivos antiguos cuyo origen aún no se conoce. Hay que completarlos antes de publicar el juego. Los archivos nuevos entran siempre como `verified`.
6. Resume las atribuciones en [`CREDITS.md`](CREDITS.md).

## English

This folder holds group 7's **editable source files** (art, sound and effects). Files loaded by the game live in `public/` (or `src/assets/` when imported through Vite).

Rules: English kebab-case names; **register every file in [`licenses.json`](licenses.json) in the same commit that adds it**, including `public/` and `src/assets/` (the test `tests/assets/asset-manifest.test.ts` fails otherwise); only allowed licenses (no NC or ND clauses); `obtained` is the date the file entered the project; `status: "pending"` is reserved for legacy files of unknown origin and must be resolved before release, while new files are always `verified`; summarise attributions in [`CREDITS.md`](CREDITS.md).
