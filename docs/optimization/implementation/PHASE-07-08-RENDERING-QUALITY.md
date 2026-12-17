# Pipeline y adaptación

El mapa PCF repetía 45 llamadas incluso sin movimiento. ShadowChanges compara matrices mundiales tras actualización de Three, proyección de la única luz con sombra, materiales, geometría, visibilidad y versión del atributo dinámico de redes. Sin otra textura ni cambios de PCF. Forzar actualización tras restauración. Si se incorporan deformaciones de vértices en shader o nuevas luces se debe ampliar la invalidación. No se agrupan bolas con materiales distintos ni se altera la composición.

Sandbox, Configuración, Resolución adaptativa. Desactivada de inicio. Ventanas de 90 muestras válidas, mediana CPU/GPU, P95 de GPU e intervalo, P99 de intervalo. Exige presión gráfica para bajar, espera 90 muestras y tres ventanas cómodas para subir. 5 puntos por paso, suelo del 75 % de la escala manual. No adapta Full, capturas acumuladas ni sin tiempos GPU. El HUD HTML conserva resolución. No estima memoria ni temperatura. No introduce perfiles dependientes de marca. El juego conserva Low. Pruebas shadow-changes y resolution-controller, tipos y lint. Desactivar el interruptor restaura la escala. Para volver a PCF continuo retirar el callback de scene.onBeforeRender.

EN · Fixed studio shadows refresh when visible caster state changes. Optional sandbox scaling is bounded and ignores presentation-only stalls. GPU timing is required.
