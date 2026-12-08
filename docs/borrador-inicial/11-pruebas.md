# Plan de pruebas y calidad

Vitest para TS puro, Pytest para API/BD, Playwright para E2E; CI en cada PR. Testear PostgreSQL real en integraciones de concurrencia. No se han ejecutado pruebas: aún es especificación.

| Caso | Resultado esperado |
|---|---|
| PHY-01: choque frontal, rasante, banda, esquinas y saque rápido | Sin túneles, NaN, energía espuria excesiva ni penetración persistente |
| PHY-02: 30/60/144 FPS y slow-motion | Mismo resultado físico dentro de tolerancia definida |
| PHY-03: rodadura, retroceso, seguir, efecto lateral | Comportamiento coherente con fixtures |
| PHY-04: repetición misma semilla/estado/inputs | Estado y eventos reproducibles; medir divergencia entre navegadores |
| RULE-01: blanca dentro, no contacto, turno y fin | Regla acordada aplicada una vez |
| SCORE-01: 1,2,4,5,6 | 1,2,5,6 válidos; reinicio tras 4 |
| SCORE-02: dos bolas mismo tiro | x2, no doble contabilización |
| SCORE-03: rebotes y bola no embocada | Bonus solo para bola que entra |
| SCORE-04: limpieza completa | WIN conforme a regla aprobada |
| FX-01: doblete/triple/última bola | Ralentización, vuelta a velocidad normal, confeti; sin alterar resultados |
| FX-02: efectos desactivados/reduced motion | Juego usable y mismas reglas |
| AI-01: Worker cancelado, sin candidato, dificultad | Fallback legal, UI no bloqueada |
| UI-01: cambio 2D/3D durante partida | Estado intacto, guía correcta |
| ECO-01: compra, falta de saldo, reintento | Sin saldo negativo ni doble cargo |
| DATA-01: recarga, offline, exportación/importación | Restaurar estado válido, rechazar formato inválido |
| API-01: acceso ajeno, CSRF, score manipulado | Rechazo, sin cambios en economía |
| API-02: concurrencia, idempotencia, conflicto | Ledger consistente |
| DEP-01: instalación local sin red posterior | Juego y CPU disponibles tras instalar recursos |
| PERF-01: calidad baja/alta, WebGL context loss | Degradación/reinicio recuperable, registrar FPS y tiempos Worker |

## Playtests
Medir duración de rondas, frecuencia de combos, tasa de victorias por nivel, distribución de puntuaciones y monedas, frecuencia de cámara lenta, claridad de UI y frustración. Ajustar valores sin alterar requisitos confirmados. Pruebas con usuarios no desarrolladores; registrar versión, dispositivo, escenarios y observaciones. Criterios de rendimiento y tolerancias se fijarán con equipos reales. No publicar clasificaciones competitivas hasta probar validador y carga del servidor.
