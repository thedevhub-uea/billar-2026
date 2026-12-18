17-12-2026 · [Resistencia y familias / Endurance and effects](RTX-20261217.md#resistencia--endurance) · [Límites y criterios / Limits and gates](KNOWN-LIMITATIONS.md). Una hora, 240 ventanas y 30 niveles medidos. Los registros del día 16 se conservan como historial. / One hour, 240 windows and 30 stress points. Earlier entries remain historical.

# Efectos del laboratorio

Celebrations consume familia, origen, semilla, cantidad y tiempo. Un slot por familia, deduplicación por semilla y tiempo, reemplazo de ráfaga anterior, reset de replay y reloj del mundo. InstancedBufferGeometry y gl_InstanceID permiten variar trayectorias sin subir buffers individuales. Cilindros con brillo y rebote, tetraedros, quads de papel, humo y chispas, anillo expansivo. Sin estado GPGPU ni eventos autoritativos. El polvo existente continúa en producción. El módulo nuevo solo se importa desde instrument.mjs, retirarlo revierte el experimento.

Chrome 1280×720, 2×24, resultados completos en results/vfx. P95 del intervalo de escena con 1000 monedas 21 ms, 10000 confetis 18 ms, 5000 chispas 17,8 ms, 1000 fragmentos 19,4 ms y 256 humos 17,6 ms. Mixta de 8153 instancias 18,3 ms. No son costes aislados ni curva monotónica. Parar aquí por exceder 16,67 ms y por presupuesto geométrico y de transparencia. GL 0, test de límite, reciclaje y deduplicación. Sin 25–100k reales, control continuo de cobertura, integración de combos ni validación artística.

EN · Six analytic effect families tested in the lab only. Combined frame P95 exceeded 60 Hz budget. No new gameplay events.
