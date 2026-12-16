# Navegación / Navigation

ES · route(inicio,fin,transitable,presupuesto) busca sobre pares enteros XZ con cuatro vecinos y heurística Manhattan. Limita la búsqueda mediante el predicado. Un resultado vacío indica objetivo inaccesible o presupuesto agotado.

EN · Use a small bounded grid. Follow adjacent pairs, interpolate by travel distance and replan after changes. Adventure patrols around a blocked cell. The open list is sorted on expansion. Benchmark before using for large crowds. City traffic currently follows a lane, without route planning.

[Ejemplo ejecutable / Runnable example](../../src/labs/adventure.ts) · [API](API_REFERENCE.md) · [Pruebas / Tests](TESTING.md)
