# Pocket Chaos · Presentación de la partida / Match presentation

**Implementado con limitaciones / Implemented with limitations.** Rama apilada en [#34](https://github.com/thedevhub-uea/billar-2026/pull/34), base `1d0feb8a5dbba4d700aa3e5e8093b98b37016073`. Mantiene las políticas D-18 a D-20, los contratos 0.1.0, el motor físico 0.2.0 y el esquema 3. Sin cambios en jefes o tienda.

## Auditoría y controles / Audit and controls

El juego ya tenía colocación, vista cenital, colisiones espaciales y redes elásticas. La barra textual obligaba a recordar el grupo. El aviso de combo llegaba con el tiro en marcha y la cámara lenta empezaba tras la caída. `loadTable` descartaba las bolas retiradas. Se conserva el selector sin canvas. El menú carga una imagen estática y la escena se importa al entrar en partida.

Elige perfil, duelo o Run. Toca el paño, usa flechas o ajusta el ángulo. En la blanca del pie de pantalla elige efecto con un toque o flechas y céntralo con Espacio. Desde la mesa, Espacio dispara, V cambia la vista y Esc pausa. Saltar cámara conserva la reproducción. Saltar tiro despacha los eventos restantes. Guardar durante la reproducción conserva el último estado estable. Pausa permite ajustar la presentación y el menú permite cambiar el perfil.

| Comparación / Comparison | Antes / Before | Después / After |
|---|---|---|
| Selector | [Perfil](before-gate.jpg) | [Perfil](after-gate.jpg) |
| Inicio | [Menú](before-menu.jpg) | [Menú](after-menu.jpg) |
| Modalidad | [Duelo](before-duel.jpg) | [Duelo](after-duel.jpg) |
| Mesa | [Bola 8](before-hud.jpg) | [Bola 8](after-hud.jpg) |

| Evidencia / Evidence | Qué revisar / Review |
|---|---|
| [Bola 9](nine.jpg) · [Chaos](turn.jpg) · [Run](run.jpg) | Números, franjas, retiradas y objetivo. Turquesa para el jugador y coral para CPU. / Numbered, striped and crossed balls and legal target. |
| [Cambio](change.jpg) · [Ajustes](settings.jpg) | Cambio de lado, modo, cámara y pausa / Turn switch, mode, camera and pause. |
| [Aproximación](basket-focus.jpg) · [Acumulación](basket-basket.jpg) · [Después](basket-settled.jpg) | Dos bolas reconstruidas y una caída real / Two reconstructed balls and one physical drop. |
| [Triple](combo.jpg) · [Total](combo-settled.jpg) · [Clear](clear.jpg) | Tiro de 1.200 o 3.600 puntos. Las capturas pueden mostrar contadores en curso. / Same shot with or without the clear multiplier. Counters may still be animating. |
| [Final](win-focus.jpg) · [Cesta](win-basket.jpg) · [Victoria](win.jpg) · [Derrota](loss.jpg) | Legalidad de la 8, faltas y revancha / Legal or illegal eight, fouls and rematch. |
| [Chromium sin WebGL](flat.jpg) · [Firefox](firefox.jpg) · [WebKit](webkit.jpg) | Ventana táctil emulada 390 × 844, DPR 2, Run, disparo y salto. / Emulated touch, Run, shoot and skip. |

## Separación de responsabilidades / Ownership

- [Director](../../src/adapters/ignite/director.ts). El Worker calcula el resultado una vez. Los eventos a 120 Hz permiten anticipar la colisión, la banda y la tronera. El director agrupa caídas cercanas, prioriza la bola decisiva, alterna el ángulo y prueba la línea de visión contra bolas. Usa una vista elevada de reserva y un corte exterior para la cesta. El seguimiento amortiguado usa la posición real de la reproducción. El reloj visual pasa a 0,79× para contacto, 0,74× para una caída, 0,57× para combo y 0,44× para la decisiva. Se restaura la lente al terminar o cancelar. CPU opcional, profundidad de campo desde Alto.
- [Cestas](../../src/adapters/ignite/baskets.ts). Bajo conserva la caída normal, Medio reconstruye posiciones estáticas. Alto y Ultra copian posición, orientación y velocidades al mundo cosmético a 240 o 480 Hz, con tres o cuatro iteraciones, reposo y tope temporal. Hasta cinco por tronera con retirada de la más antigua. Se reutilizan las mallas. En una restauración solo se infiere la cesta si la coordenada final queda cerca. El estado dinámico de la red no se guarda.
- [Presentación](../../src/ui/presentation.ts). Impacto y caída producen señal física inmediata. Tras evaluar se elige un único anuncio de turno, falta, acierto, combo o resultado. Las cantidades flotantes son importes por bola antes de multiplicadores. El desglose explica el total. La animación converge al valor real. Máximos nuevos opcionales en cada lado, guion si el guardado antiguo carece de datos. El presupuesto usa ventanas de 90 frames, p95, enfriamiento y tres ventanas cómodas para recuperar nivel. Reduce partículas, confeti, enfoque y detalle de cestas.
- [Sonido](../../src/audio/club.ts). Síntesis propia en Web Audio, ocho compases a 92 BPM, bajo, acordes con parciales, melodía, percusión y motivos de resultado. Capas según estado, cambios de compás y atenuación ante impacto o recompensa. Mezclador con compresor, límite de voces y siete controles de volumen. Se conserva el sonido espacial de IGNITE. La música requiere interacción. Sin grabaciones externas.
- [Opciones](../../src/ui/settings.ts). Preferencias locales validadas, con recuperación si falla el almacenamiento. El movimiento reducido del sistema tiene prioridad. Las opciones permiten desactivar cámara, ralentización, animación, vibración y destellos. [SDK privado alpha.2, tabla y ejemplo](../ignite/API_REFERENCE.md).
- Procedencia. Fondo `public/break.webp` renderizado con IGNITE, composición propia de bolas 8, 9 y 3. SVG, CSS, música y capturas originales de esta contribución, sujetos a los términos del repositorio. Sin dependencias ni licencias externas nuevas. Three.js conserva su aviso MIT.

## Medición / Measurements

Windows 10.0.26340, i7-10700K, RTX 3060 Ti D3D11, Chromium 160.0.8195.19. `pnpm build:worker-test`, `node scripts/club-bench.mjs after` y `node scripts/duel-graphics.mjs`. Semilla acceptance, ángulo cero, potencia 85%, 1280 × 720, 3,6 s de saque. Cada flecha compara una muestra previa y una final. El tiempo de tareas CDP incluye el clic y el arranque de la reproducción. Una respuesta del Worker físico no equivale al tiempo de decisión de la CPU.

| Perfil | FPS | p95 / p99 ms | Heap JS MB | Tareas principales ms | Respuesta Worker ms |
|---|---|---|---|---|---|
| Bajo | 144,07 → 144,09 | 7,1 / 7,1 → 7,0 / 7,1 | 106 → 99 | 830 → 834 | 60 → 57,8 |
| Alto 1 | 144,05 → 143,99 | 7,1 / 7,1 → 7,0 / 7,1 | 115 → 127 | 859 → 1084 | 57,7 → 74,1 |
| Alto 2 | 144,10 → 143,99 | 7,1 / 7,1 → 7,0 / 7,1 | 115 → 136 | 864 → 1350 | 57,6 → 95,5 |

Mesa quieta, 960 × 540, 60 intervalos, tiempo desde Jugar hasta primer frame en ms. Bajo 2553 → 2715, Medio 1099 → 1179, Alto 1103 → 2091, Ultra 1088 → 1185. Hay regresión observada en coste y carga, especialmente en Alto. La pasada final coincidió con controles de compilación. No permite atribuir todo el incremento a los efectos. No se midieron tiempo de GPU, memoria de vídeo ni coste aislado por emisor. Detalle en [saque previo](before-shot.txt), [final](after-shot.txt), [perfiles previos](before-graphics.txt) y [finales](after-graphics.txt).

## Verificación y límites / Verification and limits

- `pnpm check` y `pnpm coverage` pasaron 235 pruebas en 41 archivos, cobertura de sentencias 39,56%. Base 224. `pnpm format:check`, `pnpm build --outDir .ignite/club-dist`, `pnpm build:sdk`, `pnpm templates` y `pnpm test:consumers` pasaron, siete consumidores. El directorio alternativo protege dist histórico.
- [Pruebas de integración](../../tests/adapters/director.test.ts) comparan estados completos de reproducción, cancelación, salto y cámara apagada. La variante con blanca embocada después de tres bolas suprime los puntos. [SDK](../../tests/ignite/presentation.test.ts) cubre prioridad, tiempo, proyección, presupuestos y límites.
- `pnpm test:browser` pasó 14 de 15 en la primera ejecución. Una recarga de Vite durante la generación de plantillas interrumpió Revancha. `pnpm test:browser --grep 'eight from public break'` pasó el caso aislado. [Pruebas públicas](../../tests/browser/game.spec.ts). Para repetir las capturas, ejecutar `node scripts/club-evidence.mjs --compat --record` tras compilar el harness. Los finales y combinaciones restauran posiciones preparadas, después se juega el tiro real. Los vídeos locales de Playwright no tienen sonido. Las imágenes se revisaron visualmente, sin umbral automático de diferencia de píxeles.
- Django con DJANGO_DEBUG=true, 16 pruebas. Scripts Python, 7 pruebas. `pnpm audit --prod` sin vulnerabilidades conocidas y `pnpm licenses list --prod` MIT y Apache-2.0. Axe en selector, menú, duelo, colocación y tiro y pa11y en inicio sin infracciones comunicadas. Backend local desconectado durante las pruebas de navegador.
- Faltan validación humana, medición de picos de audio, lectores de pantalla, hardware modesto, Apple Silicon, 4K, sesiones largas y descarte de fugas. No hay prueba exhaustiva de oclusión de geometría, transición especial para cada final ni demo independiente de cada API. El fallback 2D conserva la interfaz y el reloj con un anillo de caída. No muestra la cesta 3D. Las pruebas táctiles son emuladas. No se reclama paridad de GPU ni ausencia de regresiones.

**English summary.** The previous HUD relied on text, slow motion started late and table reloads lost the basket contents. The new view plans camera cues from the existing shot log, drives only playback time and confirms rewards after evaluation. Medium retains static bodies. High and Ultra use a separate bounded IGNITE world. The menu uses original offline-rendered artwork. An original eight-bar score adapts on bar boundaries. Settings are local, validated and independent of game saves. The tables above link real gameplay captures and short measurements. High showed higher task time, heap and startup despite similar frame pacing. Concurrent checks limit attribution. Re-test on slower devices, profile prolonged play and validate sound levels, geometry and accessibility with human players before release.

**Producción / Production** · pnpm test:browser:production pasó los 15 casos en 1,3 min / All 15 tests passed in 1.3 min.
