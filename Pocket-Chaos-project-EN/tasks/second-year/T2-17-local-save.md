# T2-17 · Local saving and export

| Field | Value |
|---|---|
| Level | Second year |
| Milestone | H7 |
| Size | M |
| Depends on | T2-14 |
| Blocks | T2-19 |
| Requirements | FR-22, NFR-14, US-22, US-23, US-25 |
| Assigned to | |
| Reviewer | |

## Deliverables
- Dexie (IndexedDB): `profile` (Chips, unlocks, cosmetics, counters and records), `activeRun` (RunState + table state) and `history`.
- Autosave at the end of every shot and round. "Continue run" option in the menu.
- `SaveEnvelope` with `schemaVersion` and migrations between versions.
- JSON export and import with validation (zod or similar). Invalid files are rejected with a clear message.
- Preferences (volume, quality…) in localStorage.

## Acceptance criteria
- [ ] Reloading the page mid-round returns to exactly the same point.
- [ ] A tampered JSON (a field with the wrong type) is rejected.
- [ ] A v1 → v2 migration test with a dummy case.
