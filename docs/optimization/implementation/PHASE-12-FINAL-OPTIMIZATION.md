17-12-2026 · [Resistencia y familias / Endurance and effects](RTX-20261217.md#resistencia--endurance) · [Límites y criterios / Limits and gates](KNOWN-LIMITATIONS.md). Una hora, 240 ventanas y 30 niveles medidos. Los registros del día 16 se conservan como historial. / One hour, 240 windows and 30 stress points. Earlier entries remain historical.

> **17-12-2026** · [Campaña RTX, límites y comandos / RTX results, limits and commands](RTX-20261217.md). Código medido / Measured code 855eebe. Revisión humana requerida / Human review required.

# Segunda iteración

Los P95 macro de B/C y de la pareja IGNITE empeoraron pese al ahorro CPU. Se invirtió el orden y se amplió la prueba de 90 a 270 imágenes por versión con 25 de calentamiento por repetición. Ver results/extended. El P95 de GPU pasó de 43,44 a 42,04 ms, con P50 de 16,62 a 16,01. Hay colas grandes en ambas versiones. No se puede atribuir a temperatura sin telemetría ni declarar resuelta la regresión de las series cortas. El control de hashes conserva el resultado macro.

En passes las medianas de regiones macro fueron 14,62 ms de cintas, 5,21 de composición y 2,46 de base textil. Son imágenes distintas y no se deben sumar. La próxima comparación útil requiere separar la variación de GPU del trabajo de vértices en seguimiento. No se redujeron tramos, longitud ni conteos macro por la pérdida de detalle visible. Ensayar subdivisión de celdas que preserve los ordinales originales con referencia de imagen, antes de reducir calidad. Evitar bloquear CI por velocidades de la Radeon.

Segunda iteración visual en results/gallery. Equipos y cámara diferentes de la vista jugable. Monedas de 12 lados con profundidad, canto y brillo, trayectorias menos correlacionadas, confeti con color independiente de dirección. P95 18 ms con 1000 monedas y 18,3 ms en mezcla. Se mantiene aislado de producción. Se puede retirar la suite sin efectos sobre partidas. No aumentar hasta 100000 instancias en esta máquina. Hipótesis de mayor retorno todavía abiertas en macro, arranque del Worker y preservación de estado tras pérdida bajo estrés.

EN · Longer reverse-order macro runs show high variance in both revisions. CPU time fell, stable 60 Hz macro remains unproven. The revised effect gallery is lab-only.
