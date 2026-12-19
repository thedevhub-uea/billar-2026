# ⚙️ Motor de partida y guardado: guía para los demás grupos

> Actualización 19-12-2026. La [guía del juego público](duel/README.md) describe el esquema 3 y la reanudación explícita desde el menú. El ejemplo de mocks y el arranque automático siguientes corresponden al panel histórico.

Esta guía explica cómo se conecta cada grupo con el motor (`src/engine/`) y qué se guarda (`src/storage/`). Los contratos de datos están en `shared/` y en `docs/05-arquitectura-y-contratos.md`.

## La idea en un dibujo

```text
         ┌────────────── puertos (src/engine/ports.ts) ───────────────┐
         │ PhysicsPort   RulesPort   ScoringPort   RunPort   CpuPort  │
         └────────▲───────────▲──────────▲───────────▲─────────▲──────┘
                  │ llama     │          │           │         │
Input/UI ──────> GameEngine (máquina de estados) ──emite──> EventBus ──> render, audio, FX, UI
                  │
                  └── snapshot() ──> SaveManager ──> localStorage ──(con cuenta)──> Django
```

- El motor **solo conoce interfaces** (los puertos). Hasta que cada grupo tenga lo suyo, se usan los mocks de `src/engine/mocks/`, así nadie se queda parado.
- Render, audio, efectos e interfaz **solo escuchan** eventos del bus. Nunca cambian el estado de la partida directamente.
- El motor no toca el DOM. El navegador llama a `engine.update(dt)` en cada frame.

## Qué implementa cada grupo

| Grupo | Puerto | Archivo del puerto | Dónde va tu código |
|---|---|---|---|
| 1 Física | `PhysicsPort`: `createRack(seed, mode)`, `simulate(state, shot)` | `src/engine/ports.ts` | `src/adapters/ignite/` |
| 3 Reglas | `RulesPort`: `evaluate({mode, shooter, events, before, after})` | | `src/rules/` |
| 3 Puntuación | `ScoringPort`: `score({events, before, after, run, rule})` | | `src/scoring/` |
| 3 CPU | `CpuPort`: `chooseShot(state, level)` (async, puede ir en un Worker) | | `src/ai/` |
| 4 Roguelike | `RunPort`: `createRun`, `applyShot`, `roundStatus`, `grantRoundReward`, `startNextRound` | | `src/run/` |

Cuando tu implementación esté lista, cámbiala en **un único sitio**: `src/app.ts`.

```ts
// src/app.ts
const ports = { ...createMockPorts(), physics: new RealPhysics() };
const app = await createApp(ports);
```

Normas para tu implementación:

- **No modifiques los objetos que recibes.** Devuelve objetos nuevos. El motor ya pasa copias, pero así los tests son fiables.
- **Determinista:** misma semilla y mismas entradas, mismo resultado (RNF-02, RNF-07). Nada de `Math.random()` en `physics/`, `rules/`, `scoring/` ni `run/`: usa el RNG con semilla.
- **Sin DOM, React ni Three.js** en esas carpetas. El linter lo impide (RNF-05).

## Fases de la partida

`menu → round_intro → placing → aiming → charging → simulating → playback → evaluating → (aiming | placing | cpu_turn | round_end | game_over) → reward → shop → round_intro`

| Fase | Quién la mueve | Método |
|---|---|---|
| `menu` → `round_intro` | UI | `engine.startRun()` / `engine.startDuel('easy')` |
| `round_intro` → `aiming`/`placing` | UI | `engine.beginRound()` |
| `placing` → `aiming` | Input | `engine.placeCueBall({x, z})` |
| `aiming` → `charging` | Input | `engine.startCharging()` (y `cancelCharging()`) |
| `charging` → `playback` | Input | `engine.shoot({angle, power, spin})` |
| `playback` → `evaluating` | Motor, solo | `engine.update(dt)` en cada frame, o `engine.skipPlayback()` |
| `evaluating` → siguiente | Motor, solo | reglas + puntuación + run |
| `round_end` → `reward` | UI | `engine.continueAfterRound()` |
| `reward` → `shop` | UI | `engine.finishReward()` |
| `shop` → `round_intro` | UI | `engine.leaveShop()` |
| cualquiera → `menu` | UI | `engine.backToMenu()` (no durante un tiro) |

Para elegir carta o comprar en la tienda: `engine.updateRun(run => ({ ...run, coins: run.coins - 5, amulets: [...run.amulets, 'x'] }))`. Solo funciona en `reward` y `shop`.

Si se llama a un método en la fase equivocada, el motor lanza un error. Así los fallos se ven enseguida y no se corrompe la partida.

## Escuchar eventos (render, audio, FX, UI)

```ts
const off = app.engine.bus.on('ball_potted', ({ ball, pocket }) => playSound('pot'));
app.engine.bus.on('phase_changed', ({ to }) => showScreen(to));
off(); // dejar de escuchar
```

La lista completa y el tipo de cada evento están en `shared/events.ts`. Durante `playback`, `engine.currentPlayback` da el estado anterior al tiro, el tiro y su resultado, para que render anime las bolas. La cámara lenta se pide con `engine.setTimeScale(0.25)` y emite `slowmo`.

Si un listener lanza un error, el resto de listeners sigue funcionando: un efecto roto no congela el juego.

## Guardado

- Se guarda **solo** cada vez que la partida llega a una fase estable (después de cada tiro evaluado, entre rondas, al comprar). Al recargar la página, `createApp()` restaura la partida donde se dejó.
- Si recargas en mitad de un tiro, vuelves justo antes de ese tiro.
- Cada guardado va dentro de un `SaveEnvelope { schemaVersion, engineVersion, revision, data }`.
- **Partida dañada:** se copia aparte (`pocket-chaos:save:quarantine:*`) y se carga la anterior, o se empieza de cero. El juego no se rompe nunca.
- **Partida de una versión más nueva del juego:** se copia aparte antes de sobrescribirla.
- **Exportar e importar** (RF-22): `app.saves.exportJson()` y `app.saves.importJson(texto)`. Un JSON inválido se rechaza con `ImportError`.
- **Ajustes y progreso permanente** (volumen, récords, desbloqueos): `app.saves.updateProfile(p => ({ ...p, settings: { ...p.settings, volume: 0.5 } }))`.

### Cambiar el formato del guardado

1. Sube `CURRENT_SCHEMA_VERSION` en `src/storage/save-schema.ts`.
2. Añade la migración en `src/storage/migrations.ts` (de la versión anterior a la nueva).
3. Actualiza el esquema zod y añade un test con un guardado antiguo en `tests/storage/`.

Nunca borres una migración antigua: alguien puede tener un guardado muy viejo.

## Cuentas y sincronización

- `app.login(usuario, contraseña)` / `app.register(...)` inician sesión y sincronizan. Si en el servidor hay una partida más nueva (de otro ordenador), se carga.
- Después, cada guardado local se sube unos segundos más tarde.
- **Si los dos ordenadores han cambiado** desde la última sincronización, gana el guardado más reciente. El otro se guarda como copia (`pocket-chaos:sync-backup:<usuario>`).
- Sin conexión o sin servidor, el juego funciona igual en local.

## Panel de desarrollo

Mientras no exista la interfaz real (`src/ui/`, grupo 6), `pnpm dev` muestra un panel provisional (`src/debug/`). Sirve para jugar con los mocks, ver los eventos en directo, probar a recargar, iniciar sesión y exportar o importar el guardado. Cuando llegue la interfaz de verdad, se cambia `mountDebugPanel` en `src/main.ts`.
