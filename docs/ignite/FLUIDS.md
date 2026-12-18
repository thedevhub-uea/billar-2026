# Agua / Fluids

ES · Water(n, espaciado, profundidad) usa celdas cuadradas y paredes cerradas. Para cada cara, la diferencia de superficie acelera la corriente con arrastre lineal. Se transfiere el mismo volumen entre vecinos. El límite por cara es un cuarto de la profundidad donante. El paso se limita a 0,32 Δx dividido por el máximo de √(gh)+|u|+|v|. Se retiene el agua residual por debajo de 10⁻⁹ m. Un paso que supera 256 subdivisiones falla y puede haber avanzado parcialmente.

EN · Call pour(x,z,litres) for a source or negative sink. Set solid cells before filling. Step before reading height or sample. Probes use nearest cells and a sinusoidal wind offset. Call world.buoyancy(body,field,halfWidth,halfLength,halfHeight) before physics. Four vertical columns yield displaced mass times gravity plus relative drag. Assumes an upright rectangular hull in Y gravity. This dissipative approximation does not conserve momentum like a full shallow water solver. No erosion or multiphase simulation.

[Ejemplo ejecutable / Runnable example](../../src/labs/water.ts) · [API](API_REFERENCE.md) · [Pruebas / Tests](TESTING.md)
