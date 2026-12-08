# T2-17 · Guardado local y exportación

| Campo | Valor |
|---|---|
| Nivel | 2º |
| Hito | H7 |
| Tamaño | M |
| Depende de | T2-14 |
| Bloquea | T2-19 |
| Requisitos | RF-22, RNF-14, HU-22, HU-23, HU-25 |
| Asignado a | |
| Revisor | |

## Entregables
- Dexie (IndexedDB): `profile` (Fichas, desbloqueos, cosméticos, contadores y récords), `activeRun` (RunState + estado de mesa) e `history`.
- Guardado automático al final de cada tiro y de cada ronda. Opción de continuar la run desde el menú.
- `SaveEnvelope` con `schemaVersion` y migraciones entre versiones.
- Exportar e importar en JSON con validación (zod o similar). Se rechazan los archivos inválidos con un mensaje claro.
- Preferencias (volumen, calidad…) en localStorage.

## Criterios de aceptación
- [ ] Recargar la página en mitad de una ronda devuelve exactamente al mismo punto.
- [ ] Un JSON manipulado (con un campo de tipo incorrecto) se rechaza.
- [ ] Hay un test de migración de la v1 a la v2 con un caso ficticio.
