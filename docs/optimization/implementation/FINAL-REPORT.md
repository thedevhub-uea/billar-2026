18-12-2026 · [Informe vigente / Current report](../../ignite/integration/FINAL_INTEGRATION_REPORT.md). La recomendación del día 16 queda archivada. Usar un único PR desde codex/ignite-consolidation. / The December 16 recommendation is historical. Use the unified PR.

17-12-2026 · [Resistencia y familias / Endurance and effects](RTX-20261217.md#resistencia--endurance) · [Límites y criterios / Limits and gates](KNOWN-LIMITATIONS.md). Una hora, 240 ventanas y 30 niveles medidos. Los registros del día 16 se conservan como historial. / One hour, 240 windows and 30 stress points. Earlier entries remain historical.

> **17-12-2026** · [Campaña RTX, límites y comandos / RTX results, limits and commands](RTX-20261217.md). Código medido / Measured code 855eebe. Revisión humana requerida / Human review required.

# Pocket Chaos · Informe de implementación

16 de diciembre de 2026 · [rama](https://github.com/thedevhub-uea/billar-2026/tree/codex/full-optimization) · [PR #19 en borrador](https://github.com/thedevhub-uea/billar-2026/pull/19) · [archivos](https://github.com/thedevhub-uea/billar-2026/pull/19/files) · [CI](https://github.com/thedevhub-uea/billar-2026/pull/19/checks)

**Recomendación.** Preparado para revisión técnica independiente. Mantener el borrador. Falta resolver la variabilidad macro y verificar seguimiento, estabilidad prolongada, publicación real y hardware externo antes de recomendar integración completa.

## Resultado medido

Ryzen 7 7730U y Radeon integrada, Windows, D3D11, Chrome 158 headless, DPR 1, 1280 × 720, tres repeticiones de 30 imágenes tras 12 de calentamiento. Semilla club, controles del laboratorio. La referencia B es el árbol de la auditoría 29b535c, el código C de esta [pareja IGNITE](results/ignite-pair/chrome-core-1280.csv) es 0e4553f. El juego Low usa 896 × 504 internos. El resto de la tabla usa 1280 × 720. Las cifras se refieren a imágenes completadas por el laboratorio. Tiempos en ms, cada celda muestra B → C.

| Escena | FPS | P50 | P95 | P99 | CPU P50 | GPU P50 |
|---|---:|---:|---:|---:|---:|---:|
| Juego Low | 60,1 → 60,0 | 16,6 → 16,7 | 18,1 → 17,8 | 18,4 → 18,8 | 2,9 → 2,6 | 9,91 → 8,52 |
| Orbital | 46,2 → 59,4 | 21,7 → 16,7 | 24,9 → 18,5 | 31,4 → 22,2 | 7,6 → 2,6 | 20,33 → 15,36 |
| Macro | 47,5 → 37,3 | 19,5 → 18,3 | 33,6 → 45,3 | 45,5 → 49,0 | 7,1 → 2,5 | 18,43 → 16,72 |
| Rotura | 59,8 → 59,9 | 17,0 → 16,6 | 20,1 → 18,2 | 28,3 → 20,7 | 8,5 → 3,2 | 10,15 → 8,81 |

- La reducción del P95 orbital fue del 25,7 %. En la imagen de diagnóstico pasamos de 104 a 57 llamadas, de 2020498 a 515586 triángulos y de 177240 a cero cintas subpíxel. El plan mediano bajó de 4,1 a 0,2 ms. Se ahorran 1417920 vértices nominales de cinta (ocho por raíz). No se midieron invocaciones físicas. En reposo se evitan 45 llamadas de sombra. Con movimiento se siguen actualizando. La composición conserva una llamada.
- **Regresión macro en las series cortas.** Con las mismas 466996 fibras y tres tramos, el P95 aumentó 34,8 % en esta pareja. En [orden inverso](results/reverse/chrome-core-1280.csv) pasó de 47,0 a 46,6 ms. En la [prueba ampliada](results/extended/chrome-core-1280.csv) de 270 imágenes por versión pasó de 45,6 a 44,4 ms. La CPU de planificación mejoró en todas. Sin conclusión favorable sobre la cola GPU.
- La [matriz inicial](results/chrome-core-1280.csv) conserva los doce escenarios con CPU, GPU, P90, conteos, cargas de buffers y memoria de recursos. El paño retiene 8 MiB en Low y 32 MiB en Realistic. La rotura con 65 motas actualizó 1040 bytes de atributos en vez de 32000. En Firefox Playwright el [ensayo aislado](results/ignite/firefox-rows-960.json) bajó de 416 a 36 ms P95 con los mismos destinos y hashes. No confundir memoria del campo, heap y memoria gráfica.
- El clic de disparo en Chrome pasó de 139,7 a 2,6 ms en una observación por build. [Reproducción detectada](results/final/chrome-entries.json) a 159,3 ms, incluido el sondeo. Se demuestra que el clic deja libre la interfaz antes. Falta un ensayo repetido de latencia hasta movimiento visible. El solver conserva su coste fuera del hilo UI.
- [Seguimiento](results/final/chrome-core-1280.json) sigue siendo costoso, 68,7 ms P95 a 720p. Orbital a 1080p alcanzó 31,9 FPS y a 1440p el P95 fue de 59,1 ms en 15 muestras. No se ensayó 4K. En este equipo se recomienda Low para juego, 720p Medium para vista general y macro para inspección. No hay garantía de 60 FPS estables.
- En la [segunda galería](results/gallery/chrome-celebration-1280.json), 1000 monedas dieron 18 ms P95, 10000 confetis 17,6 ms y la mezcla de 8153 instancias 18,3 ms. Son escenas completas y ráfagas breves. [Comparación visual y capturas](FINAL-VISUAL-COMPARISON.md).

## Arquitectura y decisiones

GameEngine conserva la secuencia de eventos y el último guardado estable. El adaptador de IGNITE gestiona el Worker, su cancelación al restaurar y la vía síncrona de respaldo. IGNITE mantiene la simulación separada de WebGL 2. La vista agrupa filas contiguas sin copias, compara la máscara exacta de historial y contactos al reutilizar planes, reparte prefijos bajo saturación y conserva Full y Unrestricted. La restauración regenera PMREM y mantiene la mesa en pausa. Un interruptor del sandbox controla resolución por ventanas cuando existen temporizadores GPU. La galería usa el reloj simulado, sin alterar eventos del juego.

Aportaciones de implementación sobre la auditoría: reparto por demanda acumulada, comprobación exacta de máscaras sin congelar el campo, prueba pareada desde objetos Git sin cambiar el checkout y comprobación del reloj en el evento de pérdida. No se cambió de backend. El uso de otro solver, TAA o cómputo persistente no tiene aún evidencia suficiente para justificar su coste de integración.

## Estado y límites

- [Fases y decisiones](STATUS.md) · [validación](PHASE-11-VALIDATION.md) · [segunda iteración](PHASE-12-FINAL-OPTIMIZATION.md) · [reproducción externa](CROSS-HARDWARE-VALIDATION.md).
- 150 pruebas frontend, siete de gobernanza, TypeScript, lint, formato y build local. Aviso de tamaño de chunk. Los dos 404 de CSRF pertenecen a la prueba estática sin Django. Ver checks de la PR para el SHA vigente. No se modificaron main, permisos, políticas de publicación ni dist. El merge local autorizado incorporó main a la rama de trabajo.
- Santiago debe revisar dirección visual, transiciones, nivel de saturación, comportamiento al restaurar, control manual y latencia del primer tiro. Otro colaborador debe repetir BC y CB en los dos Mac, RTX, Firefox estable y Safari, y revisar integración del Worker, recuperación y memoria. Validar CSP y PWA en un entorno de prueba autorizado. Los cambios de arte y laboratorio se pueden separar del transporte y del adaptador si la revisión lo requiere.
- Próximo trabajo de mayor retorno: aislar GPU de cintas y composición durante seguimiento con frecuencias controladas, medir primer movimiento a varios niveles de carga y probar sesiones largas con pérdidas repetidas. No se ha certificado ausencia de fugas, saturación universal ni estabilidad en esos equipos.

EN · Ready for independent engineering review, not recommended for integration yet. The orbital and Firefox results improved, while short macro runs regressed and longer runs varied. The Worker reduces click blocking. First visible motion, tracking, sustained memory use, visual transitions and external platforms still require validation.
