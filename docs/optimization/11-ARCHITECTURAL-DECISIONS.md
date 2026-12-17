# 11 · Registro de decisiones de arquitectura

Estado de revisión del 15-12-2026. Son recomendaciones de la fase de análisis. Ninguna autoriza cambiar el producto. Las fases de [09](09-IMPLEMENTATION-ROADMAP.md) especifican alcance, dependencias, complejidad, archivos y vuelta atrás. [10](10-TESTING-AND-ACCEPTANCE.md) fija las comprobaciones.

### ADR 01 · Conservar autoridad en CPU y separar configuración · Recomendada · Fase 2

**Evidencia.** `gamePhysics` y las tres reproducciones convergen. Variar el campo físico con idéntica base Low mueve la blanca medio milímetro en 2 s. El menú del laboratorio permite hacerlo deliberadamente.

**Decisión.** Un solo modelo autoritativo, ticks fijos, configuración inmutable durante el tiro y campos visuales derivados. Un controlador de calidad solo cambia propiedades visuales. No usar posición, tiempo ni presión leídos de la GPU para aplicar fuerzas. Mantener el modo experimental ajustable y guardar sus parámetros de replay. Se conserva el coste de memoria de Cloth a cambio de orden y portabilidad. Reabrir únicamente con evidencia de equivalencia de pasos y contratos.

### ADR 02 · Transporte por origen acotado · Recomendada para validar · Fase 1

**Evidencia.** El [A/B de filas](03-BOTTLENECK-ANALYSIS.md) separa 97 llamadas con el mismo destino pero tiempos radicalmente distintos en un navegador. Chromium no muestra la misma sensibilidad.

**Decisión.** Reproducir en versión estable y comparar un origen temporal delimitado o varias bandas mediante API pública, con fallback de rangos del motor. El array de origen completo y skip son sospechosos conjuntamente. No afirmar que Firefox copie toda la textura internamente. Evitar el parche de contexto del laboratorio, una regla de navegador por nombre o subir siempre 32 MiB. Si no se reproducen los picos, conservar las evidencias y no extender producción.

### ADR 03 · Tiempo real con una sola imagen presupuestada · Recomendada · Fases 3–4

**Evidencia.** Full a 0,6 cae a 20,8 ms medianos con dos tandas. Unrestricted necesita unos nueve segundos por imagen en C. Orbital y macro presentan contribuciones opuestas de las cintas.

**Decisión.** Distinguir captura, interacción y laboratorio. El perfil jugable debe terminar con una tanda y respetar los límites temporal y espacial. Reutilizar el ID de tile y ordinal, recortar antes de empaquetar y preservar geometría donde cambia la imagen. Ensayar primero caché de estado idéntico. No asumir que una vista estática implica huella estática. Evitar hardcodes por marca de GPU. Si aparece discontinuidad volver a planificación actual.

### ADR 04 · Híbrido mínimo y extensible · Recomendada condicionada · Fase 4

**Evidencia.** [Comparación visual](10-TESTING-AND-ACCEPTANCE.md). Un tramo y dos tramos pierden estructura en planos macro. La extensión del shader de fragmentos influye en la duración del lote.

**Decisión.** Proteger macro individual y material lejano. Medir transición con energía residual y nivel de relieve antes de construir clusters. Descartar por defecto shells, POM general y TAA. Se admite un prototipo por técnica con la misma muestra de referencia y tolerancia. La métrica visual exige revisión humana de estilo y movimiento.

### ADR 05 · Aislar el tiro del presupuesto de render · Recomendada condicionada · Fase 2

**Evidencia.** Los costes de 21 y 34,1 ms aparecen antes de que exista la reproducción. El panel registra un primer clic todavía mayor.

**Decisión.** Medir el flujo completo de un Worker con ID de tiro y respuesta transaccional junto a un control cooperativo. Reservar estado de simulación, bloquear entradas incompatibles, mantener UI y tratar cancelación o error como en la ruta actual. No modificar la secuencia de contactos, ni duplicar el avance entre autoridad, Worker y replay. Si el primer tick empeora y la UI no gana continuidad, mantener el puerto actual y perfilar sus asignaciones.

### ADR 06 · Efectos locales con coste por cobertura · Recomendada condicionada · Fase 6

**Evidencia.** A 100k, una sola llamada de puntos cambia su mediana de 0,171 a 1,731 ms al pasar de 4 a 32 px. La implementación actual de polvo no escala de forma analítica en GPU.

**Decisión.** Eventos inmutables con semilla y reloj, emisiones acotadas, mallas y quads instanciados cuando la silueta aporte algo. Reglas y mercancía concedida permanecen independientes del dibujo. Pool local cuando llegue la primera familia que lo requiera. Conservar polvo y marcas existentes. Discutir ampliaciones de `shared` con todos los grupos antes de escribirlas.

### ADR 07 · Mantener WebGL 2 y diagnóstico portable · Recomendada · Fases 5, 7–9

**Evidencia.** WebGL 2 cubre los tres navegadores probados. Los temporizadores son opcionales. La estabilidad del inventario de Three en una sola vista no garantiza recuperación de contexto ni capacidad en Apple.

**Decisión.** Conservar WebGL 2, testear capacidades por función y muestrear tiempos por subsistema. Tratar capturas de software por separado. Sin nueva dependencia de entrega. WebGPU, segundo backend, render graph y cómputo persistente quedan pospuestos. Reabrir solo si una prueba con cargas reales supera el mejor camino WebGL compatible incluyendo su coste de mantenimiento.
