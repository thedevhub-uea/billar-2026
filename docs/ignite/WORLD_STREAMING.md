# Sectores / World streaming

EN · The fourth constructor argument limits distant loads per update, defaulting to immediate creation. Near collision sectors always take priority. A cell change invalidates queued work. Calls within the cell drain the remaining queue. This is a fixed-step budget, so a rendered frame can include several updates. See [fault and eviction tests](../../tests/ignite/stability.test.ts) and [travel probe](../../scripts/ignite-travel.mjs).

ES · Sectors(ancho, radio, crear, presupuestoOpcional) mantiene una ventana cuadrada. update(x,z,vx,vz) recalcula prioridades al cambiar de celda y consume la cola en llamadas sucesivas. pending indica cuántas altas faltan. La ciudad crea los vecinos de colisión antes de simular y hasta dos sectores lejanos por llamada. Pueden coincidir varios pasos fijos en un frame. El valor por defecto conserva la creación inmediata. La velocidad ordena prioridades y una celda extra evita recargas en el borde. Con radio r el máximo residente es (2r+3)². La creación es síncrona.

EN · Provide dispose for every sector and detail(near) to switch colliders and detail batches at Chebyshev distance one. Keep persistent actors outside the group. In Open World use ?demo=city&radius=1 or 4 for different scales. Generation uses per-cell seeds. No persistent disk state or origin rebasing.

[Ejemplo ejecutable / Runnable example](../../src/labs/city.ts) · [API](API_REFERENCE.md) · [Pruebas / Tests](TESTING.md)
