# Integración de IGNITE / IGNITE integration

## 18-12-2026 · Integración única / Single integration

**ES** · Revisar únicamente [codex/ignite-consolidation](https://github.com/thedevhub-uea/billar-2026/compare/main...codex/ignite-consolidation) contra main. #19 y #32 son fuentes históricas. Mantener sus ramas. Excluir los diez commits locales de Apple M1 y seguir su [guía separada](M1-FOLLOW-UP.md) tras la fusión. [Informe](FINAL_INTEGRATION_REPORT.md) · [Mapa de 55 commits](commit-map.csv).

**EN** · The unified branch starts from the complete integrated SDK tree. Preserve both source branches. The original two-PR sequence is retired. Keep M1 work separate until the unified change reaches main.

| Referencia de origen / Source | SHA original | Equivalente / Equivalent | Árbol compartido / Shared tree |
|---|---|---|---|
| main | e20f4550ee3829c632512976b6495809e30d5ec5 | sin cambios / unchanged | c6b11f2fbde07c65b4a5aa4fb9b4e2e35e385f34 |
| [#19](https://github.com/thedevhub-uea/billar-2026/pull/19) | 3846b0b31aafd4dc016087a90335ba27d3d6e427 | 8c9eb445cce678a5fbfae75b1ef936905f2340db | 4b9ce434338245fb677d4c26c6a7a56fba174b6a |
| [#32](https://github.com/thedevhub-uea/billar-2026/pull/32) | 88055036826e9c4b977ce3d8a461ea7404da487b | c5d5a0cf96e1f2ea2a0026bfa2e665b0063cfe76 | 81673a8932c3697e9aca051e9d809c25cf27895e |

Antes de reconstruir se guardaron las referencias locales refs/backup/ignite-20261218/main, pr19 y pr32 y un bundle completo verificado en el directorio Git, ignite-backups/20261218/ignite-originals.bundle. SHA-256 ad31c207cf0ae523f0e387baf7be354c90dcaf96b5d34ad12c672d27f416a61a. La copia privada de metadatos conserva las identidades originales. El mapa público omite los correos personales.

**Autoría / Authorship** · Se conservaron los 12 commits de Dani Fielding y los 23 identificados como Santiago sin cambiar ningún byte. En las intervenciones de Santiago posteriores a 7c7b821 y 6d818d0 se corrigieron 20 identidades Git de OpenAI Codex en autor y committer a Santiago Fernández Sánchez (@S-Santiago). Se confirmó la cuenta por GitHub CLI y su noreply en el historial. No había trailers de coautor de Codex en el rango. Se conservan las declaraciones de IA y los roles humanos originales en los registros. No se modificaron commits de main.

**EN** · The reconstruction kept all 35 human commits and corrected author and committer fields only for the 20 tool-attributed commits in Santiago's previous intervention. No Codex co-author trailers were present. Every corresponding tree is equal, with unchanged timestamps, messages and ordered parent relationships. The map also covers merges. Earlier performance files retain the original commit IDs. The full bundle and original metadata stay local. The only follow-up diff is documentation, contribution records and release notes.

## Historial del ensayo / Historical rehearsal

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

El ensayo anterior explica la resolución de conflictos. El procedimiento vigente es el del PR unificado. / This rehearsal documents past conflict resolution. Use the single-PR procedure above.
