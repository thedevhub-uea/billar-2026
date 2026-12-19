# Pocket Chaos · Traspaso / Handoff

> [Cámaras, HUD, música y evidencias / Camera, HUD, music and evidence](docs/club/README.md) · [SDK alpha.2](docs/ignite/API_REFERENCE.md)

> **19-12-2026 · [Juego público / Public game](docs/duel/README.md)**. En `/` confirma la calidad y elige Duelo, Run o Mesa libre para el sandbox. El panel sigue en `/debug.html`. La composición real y el esquema 3 sustituyen las indicaciones históricas que siguen. / At `/` confirm quality, then choose CPU duel, Run or Free play for the sandbox. The panel remains at `/debug.html`. Live ports and schema 3 supersede the following historical instructions.

## Inicio / Start

Node 20 · pnpm 10 · [Django opcional / optional Django](backend/README.md)

```sh
corepack enable
pnpm install --frozen-lockfile
pnpm dev
```

- ES · Abre `/` para entrar directamente en Pocket Chaos con IGNITE: los diez escenarios, las cinco cámaras, fotografía, diagnósticos y selección independiente de mesa y taco. Abre `/debug.html` → New run → Start round → Angle / Power → Shoot para el panel de desarrollo del motor del juego. Speed ajusta la reproducción. Activa Dynamic fibers para ver las zonas móviles. Sin WebGL 2 queda el esquema 2D. Comparten solo la preferencia de equipo. F8 recupera Texture Only. Extreme y Unrestricted son experimentales.
- EN · Open `/` to go straight into Pocket Chaos with IGNITE: ten scenarios, five cameras, photography, diagnostics and independent table and cue selection. Open `/debug.html` → New run → Start round → Angle / Power → Shoot for the game engine development panel. Speed controls playback. Enable Dynamic fibers for moving zones. Without WebGL 2 the 2D diagram remains. They share only the equipment preference. F8 restores Texture Only. Extreme and Unrestricted are experimental.

## Extensión / Extension

| Área / Area | ES | EN |
|---|---|---|
| src/ignite/sim | Cambia World.advance, cue, ball, table, net y cloth aquí. Conserva metros, segundos y el orden de contactos. | Edit World.advance, cue, ball, table, net and cloth here. Keep metres, seconds and contact order. |
| src/adapters/ignite/game-physics.ts | gamePhysics implementa PhysicsPort. loadTable convierte XZ y giro. onContact traduce impactos y troneras a eventos relativos a 120 Hz. | gamePhysics implements PhysicsPort. loadTable maps XZ and spin. onContact maps contacts and pockets to relative 120 Hz events. |
| src/adapters/ignite/game-view.ts | Reproduce con el mismo World a 480 Hz. onImpact alimenta audio y tiza. Una View por documento, frame por fotograma y dispose al salir. | Replay with the same World at 480 Hz. onImpact drives sound and chalk. One View per document, frame per animation frame and dispose on exit. |
| equipment.ts · view | Registra fábricas en inventory, materiales en model y acabados en finish. Usa View.equip y sus cachés. No dupliques Cloth ni el renderizador. | Register factories in inventory, materials in model and finishes via finish. Use View.equip and its caches. Keep one Cloth per world and reuse the renderer. |
| fiber-settings.ts · view/coverage.ts | Valida presets con validate y App.configureFibers. Revisa las máscaras de wear, uniforms y fiber-material en ambas mesas. | Validate presets via validate and App.configureFibers. Check wear masks, uniforms and fiber-material on both tables. |
| src/engine/ports.ts | Añade reglas y mecánicas mediante los puertos e inyéctalas en src/app.ts. Mantén el sandbox fuera del bus de juego. | Add rules and mechanics through ports wired in src/app.ts. Keep the sandbox off the game bus. |

## Límites / Limits

ES · Se conservan el panel temporal, rondas, duelo, premios, tienda, guardado y sincronización. Reglas, puntuación, progresión e IA siguen usando mocks. Las cartas y amuletos del panel modifican listas. La física anterior y las demos gráficas quedan como referencia y para sus pruebas, fuera de las dos entradas. El motor local 0.2.0 mantiene el contrato compartido y el guardado XZ. Al terminar el tiro se descartan orientación, paño y redes. No reproduzcas tiros históricos esperando trayectorias iguales. Solo se admite la mesa estándar y hasta 16 bolas. Una salida al suelo queda fuera del juego sin evento específico en el contrato actual. Revisar con los grupos la extensión del contrato, el coste síncrono del tiro y el desmontaje antes de permitir varias escenas en un documento.

EN · The temporary panel, rounds, duel, rewards, shop, saves and sync remain. Rules, scoring, progression and CPU still use mocks. Panel cards and amulets modify lists. Earlier physics and graphics demos remain for reference and tests outside both entry points. Local engine 0.2.0 keeps the shared contract and XZ saves. Orientation, cloth and net state reset after a shot. Historical trajectories will differ. Only the standard table and up to 16 balls are supported. A ball on the floor leaves play without a dedicated event in the current contract. Coordinate contract extensions, profile synchronous shots and review teardown before mounting multiple scenes per document.

## Verificación / Verification

`pnpm check` · `pnpm format:check` · `pnpm coverage` · `pnpm build` · [Protocolo / Policy](CONTRIBUTING.md) · [Origen / Origin](docs/origin/MANIFEST.md)

ES · Prueba Shoot → Skip → recarga y verifica el guardado. En sandbox combina ambos tacos y mesas, cambia cámaras y prueba Full Table Geometry con densidad 0,02 y F8. Para cada cambio añade registro en docs/changes y la línea bilingüe exacta en Unreleased. Ejecuta el validador tras el commit.

EN · Test Shoot → Skip → reload and check the save. In the sandbox pair each cue and table, switch cameras and try Full Table Geometry at density 0.02 and F8. For each change add a docs/changes record and the exact bilingual Unreleased line. Run the validator after committing.
