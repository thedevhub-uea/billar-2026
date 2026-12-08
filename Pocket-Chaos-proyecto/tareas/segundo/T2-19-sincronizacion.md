# T2-19 · Sincronización cliente–servidor

| Campo | Valor |
|---|---|
| Nivel | 2º |
| Hito | H7 |
| Tamaño | M |
| Depende de | T2-17, T2-18 |
| Requisitos | RF-18, RF-21, HU-24 |
| Asignado a | |
| Revisor | |

## Entregables
- Pantallas de login, registro y cierre de sesión. El modo invitado sigue funcionando.
- Cola de sincronización en IndexedDB: las runs terminadas sin conexión se envían al volver la red.
- Política de conflictos documentada: los desbloqueos se unen (unión de conjuntos), los récords se quedan con el máximo y las runs se identifican por UUID.
- Opción "vincular invitado a cuenta" que sube el progreso local una sola vez.
- Indicador de estado de sincronización en el menú.

## Criterios de aceptación
- [ ] Jugar sin conexión y luego conectarse: el progreso aparece en otro navegador.
- [ ] Hay un test E2E con el servidor parado que demuestra que el juego no se bloquea.
