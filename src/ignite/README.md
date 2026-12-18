# IGNITE

**Interactive Graphics and Next-generation Integrated Technology Engine**

ES · Motor de física y gráficos 3D de billar basado en WebGL 2 y Three.js. Pocket Chaos lo usa como motor oficial, pero IGNITE no depende del juego: no lo conoce y puede reutilizarse en otros proyectos. Procede del proyecto Billiards Reality; su procedencia está en [docs/origin](../../docs/origin/README.md).

EN · Billiards physics and 3D graphics engine built on WebGL 2 and Three.js. Pocket Chaos uses it as its official engine, but IGNITE does not depend on the game: it knows nothing about it and can be reused in other projects. It comes from the Billiards Reality project; its provenance is in [docs/origin](../../docs/origin/README.md).

ES · Para otros juegos usa el [SDK generalista](../../docs/ignite/README.md) y sus [demos](../../docs/ignite/GETTING_STARTED.md). Esta página describe el subsistema de billar.

EN · For other games see the [general SDK](../../docs/ignite/README.md) and [examples](../../docs/ignite/GETTING_STARTED.md). This page describes the billiards subsystem.

## Estructura / Layout

| Carpeta / Folder | ES | EN |
|---|---|---|
| `sim/` | Simulación: bolas, mesa, taco, paño, redes y repetición. Solo usa las matemáticas de Three.js, sin DOM. `scenarios.ts` es la excepción porque dirige la cámara. | Simulation: balls, table, cue, cloth, nets and replay. Uses Three.js maths only, no DOM. `scenarios.ts` is the exception because it drives the camera. |
| `view/` | Escena, materiales, cámara, partículas y posproceso. | Scene, materials, camera, particles and post-processing. |
| `ui/` | Interfaz del sandbox. | Sandbox interface. |
| `audio.ts`, `config.ts`, `equipment.ts`, `fiber-settings.ts` | Sonido, perfiles de calidad, equipamiento y ajustes del paño. | Sound, quality profiles, equipment and cloth settings. |
| `extension.ts` | Punto de extensión opcional del sandbox: un panel propio y avisos de cada tiro. | Optional sandbox extension point: one custom panel and shot hooks. |
| `main.ts`, `app.ts` | Aplicación del juego. La página principal (`/`) la arranca desde `src/adapters/ignite/sandbox.ts`. | Game application. The main page (`/`) starts it from `src/adapters/ignite/sandbox.ts`. |

## Reglas / Rules

- ES · `src/ignite` no puede importar `@shared`, `engine`, `storage`, `api`, `adapters` ni las propuestas de los grupos 1 y 2. Lo comprueba `eslint.config.js`. El juego se conecta desde [`src/adapters/ignite`](../adapters/ignite/game-physics.ts).
- EN · `src/ignite` may not import `@shared`, `engine`, `storage`, `api`, `adapters` or the group 1 and 2 proposals. `eslint.config.js` enforces it. The game connects to it from [`src/adapters/ignite`](../adapters/ignite/game-physics.ts).

## Reutilizar en otro proyecto / Reuse in another project

ES · Copia `src/ignite/` y añade `three` (la versión está en `package.json`). Crea un adaptador propio, como el de `src/adapters/ignite`, para traducir su estado y sus eventos a tu juego. Todavía no se publica como paquete: extraerlo a un paquete aparte es el siguiente paso si otro proyecto lo necesita.

EN · Copy `src/ignite/` and add `three` (the version is in `package.json`). Write your own adapter, like the one in `src/adapters/ignite`, to translate its state and events into your game. It is not published as a package yet: extracting it into a separate package is the next step if another project needs it.

## Limitaciones conocidas / Known limitations

- ES · El billar aún carece de una API de paquete estable. Los adaptadores importan los módulos directamente.
- EN · Billiards does not yet have a stable package API. Adapters import modules directly.
- ES · `sim/scenarios.ts` depende del `Rig` de cámara de `view/`.
- EN · `sim/scenarios.ts` depends on the camera `Rig` in `view/`.
