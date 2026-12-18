# Partículas / Particles

ES · Crea Particles(capacidad), enlaza stage.points(pool,color,tamaño) una vez y usa emit(x,y,z,vx,vy,vz,vida). Avanza step(dt,gravedad,arrastre,suelo) en fixed. Al saturarse se sobrescriben posiciones en anillo. La vida se mide en segundos.

EN · One batch uses typed position, velocity and lifetime buffers. Expiration swaps with the last active slot, so indices are unstable. Stage uploads only the active range. The lab has three 20k pools, one 650-slot burst pool and a slider. Capacity is a ceiling, not a measured live count.

[Ejemplo ejecutable / Runnable example](../../src/labs/vfx.ts) · [API](API_REFERENCE.md) · [Pruebas / Tests](TESTING.md)
