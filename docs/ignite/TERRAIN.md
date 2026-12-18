# Terreno / Terrain

ES · Usa Terrain.hills(seed,amplitud) como función global. Para teselas contiguas desplaza las coordenadas antes de llamar a esa misma función. Terrain(celdas,paso,fn) guarda (celdas+1)² alturas por columnas. Pasa heights, rows, cols y scale al colisionador estático.

EN · Build grid(cells,width,finish) and set its vertices with update((x,z)=>terrain.height(x,z)). Height lookup is bilinear. Physics triangles can differ inside a cell. Instance trees in batches and dispose their geometry, material and instance data on sector eviction. Equal spacing avoids seams. Mixed terrain LOD is future work.

[Ejemplo ejecutable / Runnable example](../../src/labs/adventure.ts) · [API](API_REFERENCE.md) · [Pruebas / Tests](TESTING.md)
