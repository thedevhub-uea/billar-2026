# Integración local / Local integration

17-12-2026. Dos borradores abiertos. GitHub mostraba conflicto en #19 y #32 fusionable. Sin cambios locales iniciales. / Two open drafts, #19 conflicted, #32 mergeable. Clean initial checkout.

| Base histórica #19 | A main | B #19 | C #32 |
|---|---|---|---|
| 10f11dcb48116a7c6d4b585dcb050b572771c400 | e20f4550ee3829c632512976b6495809e30d5ec5 | 7c7b821cf03b5190a84b66ea09e9ebf0db624875 | 6d818d048c22aa6ec9e6d1422adb4fd6fd980588 |

[Inventario de árboles / Tree inventory](paths.csv) · main y #19 desde la base común, #32 desde A. D incorpora A en B sin el SDK. E incorpora D en C en rama local antes de avanzar #32. / D reconciles A into B without the SDK. E stages D on C before advancing #32.

| Solape / Overlap | Riesgo y resolución / Risk and resolution | Prueba / Gate |
|---|---|---|
| src/app.ts, engine/game-engine.ts (conflicto / conflict) | Conservar reglas, CPU y scoring de #30 con Worker del tiro. Restaurar cancela el cálculo y borra decisiones / Keep #30 rules, CPU and scoring with shot Worker. Restore cancels work and clears decisions | restore, timeout, replay, duel |
| RELEASE_NOTES.md (conflicto / conflict), docs/changes | Conservar entradas, corregir metadatos de #30 como 6d818d0 / Keep entries and verified #30 metadata | contributions.py |
| ports, engine tests, sim | Puerto opcional, nuevos contactos, sin cambio de reloj / Optional port, new contacts, unchanged clock | hashes, scoring |
| ignite/app, main, UI, view | Separar calidad, conservar entrada táctil y cenital #31, recuperar contexto / Keep touch, top-down and recovery independent of visual presets | 6/V, F8, shaders, pause |
| adapters/ignite, feedback | En E inyectar efectos del juego, evitar eventos dobles / Inject game feedback once in E | sandbox, bus, replay |
| sdk, labs, scripts, lockfile | Rapier opcional solo en E / Optional Rapier only in E | boundaries, consumers, PWA |
| README, dist, shared, CI | Preservar versiones de main y documentación del SDK / Keep main artifacts and SDK docs | diff, isolated builds |

Revisar #19 primero. Tras aprobación y fusión humana, incorporar main en #32, comparar árboles incluso con squash, evitar cherry-picks duplicados, repetir controles y revisión de otro grupo y CODEOWNERS. / Review #19 first. After human merge refresh #32 from main, check tree equivalence even with squash, avoid duplicate cherry-picks and repeat checks and independent reviews.
