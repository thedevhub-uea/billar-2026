# Sectores / World streaming

ES · Sectors(ancho,radio,crear) mantiene una ventana cuadrada. update(x,z,vx,vz) solo hace trabajo de carga al cambiar de celda. La velocidad ordena prioridades y una celda extra evita recargas en el borde. Con radio r el máximo residente es (2r+3)². La creación es síncrona.

EN · Provide dispose for every sector and detail(near) to switch colliders and detail batches at Chebyshev distance one. Keep persistent actors outside the group. In Open World use ?demo=city&radius=1 or 4 for different scales. Generation uses per-cell seeds. No persistent disk state or origin rebasing.

[Ejemplo ejecutable / Runnable example](../../src/labs/city.ts) · [API](API_REFERENCE.md) · [Pruebas / Tests](TESTING.md)
