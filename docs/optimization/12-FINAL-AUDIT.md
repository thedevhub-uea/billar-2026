# 12 · Cierre de la auditoría inicial

**Estado** · Análisis previo a implementación. Fecha 15-12-2026. Revisión `9412be008959870ce24d5ed6cbade7ae259dc59f`. No se ha optimizado el producto ni se han aceptado nuevas prestaciones.

## Dictamen

La arquitectura actual puede evolucionar sin reescritura. En este equipo la ruta de juego Low no dibuja cintas salvo activación manual. En el sandbox el fondo Adaptive sigue enviándolas aunque su contribución orbital sea diminuta. En macro sí construyen una señal visual difícil de sustituir. El hallazgo más urgente de portabilidad fue el tiempo de llamadas de actualización parcial en Firefox de automatización. La optimización propuesta empieza por conservar los mismos datos con otro transporte y por medir el bloqueo al disparar.

La línea base revela tres fenómenos distintos. Una pausa de UI por tiro puede superar todo el tiempo de un frame sin que la reproducción sea lenta. Un plan de cobertura puede costar más en CPU que dibujar su geometría en GPU en una vista general. Un modo de captura puede completar miles de millones de cintas de forma incremental y seguir siendo inadecuado para jugar.

## Inventario entregado

- [13 documentos relacionados](00-EXECUTIVE-SUMMARY.md), [plan de fases](09-IMPLEMENTATION-ROADMAP.md) y [decisiones propuestas](11-ARCHITECTURAL-DECISIONS.md). Referencias de origen y literatura junto a los razonamientos pertinentes.
- [Laboratorio](lab/) de seis archivos. Ejecución con Vite en memoria, inspección de la distribución versionada, captura de consultas por región, verificación de transporte, diagnóstico de raíces y banco de estrés de puntos. [Página portátil](lab/browser.html) comprobada en Chrome para repetir en otros navegadores mediante Vite.
- [Evidencias](evidence/) con 23 JSON, cinco láminas WebP y un [CSV de 1.270 distribuciones](evidence/summary.csv). La traza de UI se guarda como eventos seleccionados en los JSON de entradas. El CSV sirve para comparar estadísticos. Conservar también los JSON, que incluyen recuentos, ajustes, versión y condiciones de cada prueba. No todas las muestras crudas se guardan.
- El laboratorio es local y no forma parte de los dos entry points. Se restauró `node_modules` ignorado con lockfile congelado. Playwright Core y el Firefox de pruebas se instalaron en temporal. El registro del cambio y su línea bilingüe son las únicas ediciones documentales fuera de esta carpeta.

## Evidencias que cambian el orden de trabajo

| Observación medida | Alcance de la conclusión |
|---|---|
| Firefox, 97 filas medianas. Llamadas de textura 512 ms frente a 3 ms en el control acotado. Hash del campo CPU y GPU idéntico al cierre. | Probar vistas o bandas de tamaño exacto antes de degradar precisión. El coste interno del navegador queda sin descomponer. |
| Rotura de duelo 21 ms, con efecto 34,1 ms al resolver por completo. Tres tiradas deterministas reconstruidas a 30/60/144 con error XZ cero. | Preservar el solver. Medir partición del trabajo para liberar la UI. |
| 177.240 cintas en orbital. CPU de vista congelada 3,0 frente a 1,2 ms al reutilizar plan. | Hay margen para evitar planificación repetida. No se demostró aumento de FPS. |
| 466.996 candidatas en macro, 155.655 anclas dentro de clip tras rechazo. SSIM de 0,281 al retirar cintas. | Priorizar la selección espacial conservadora y mantener la resolución de detalle. |
| Full 460 a 1280 × 800, tres envíos completos entre 8,97 y 9,33 s. | Preservar el modo de investigación e impedir arrastrar sus límites al tiempo real. |
| 100k puntos de 32 px cuestan 1,731 ms medianos de región GPU en un prototipo simple. | Posible capacidad para efectos numerosos. La complejidad real, profundidad y mezcla necesitan controles por familia. |
| 28.800 imágenes en 60 roturas con contadores estables y máximo de 26 ms. | No apareció crecimiento sostenido de recursos enumerados. El ensayo no demuestra ausencia de fugas en sesiones de horas. |

## Restricciones y validación

Pasaron `pnpm check` (lint, tipos y 142 pruebas de 17 archivos), `pnpm format:check`, `python -B -m unittest discover -s scripts` (7 pruebas) y `node docs/optimization/lab/verify.mjs`. La validación del registro se realiza también sobre el árbol de trabajo mediante las funciones del validador del club. El comando de validación entre commits no puede auditar cambios todavía sin commit. No se ejecutó build de producto para evitar sobrescribir dist. No se modificó ni se probó el backend opcional.

Sin confirmación en hardware A, B y D, Safari, versiones estables alternativas, pantallas reales, Linux o macOS. El control de software a baja resolución rondó 186–189 ms medianos por imagen, sin extrapolación a hardware. Sin medición exacta de residencia GPU, tráfico físico de bus, invocaciones VS/PS o latencia de pantalla. No hay validación de clusters, POM, TAA, WebGPU o Worker de producción. Las métricas visuales y de temporización tienen [límites y protocolos de extensión](10-TESTING-AND-ACCEPTANCE.md).

**Siguiente decisión** · Autorizar una primera intervención de producción solo después de reproducir el problema de filas en Firefox estable con interfaz y confirmar el camino de copia público de Three. Comparar cortes de origen y bandas con iguales eventos y píxeles. Reservar para revisión propia el puerto asíncrono, los límites jugables y la calibración artística. Ninguna de estas decisiones implica ampliar el contrato compartido o adoptar dependencias. El trabajo permanece local, sin commit, push ni despliegue.
