# Matriz de validación

- `pnpm test:browser:production` 17/17 en el primer corte B. Playwright Chromium completa dos Chaos en hot-seat de principio a fin, recarga el segundo turno y continúa sin conectividad. Comprueba ausencia de WebSocket y de decisiones CPU, resultados, revancha y salida. Las victorias CPU clásicas incluyen saque, guardado y recarga. Las victorias humanas clásicas desde guardado avanzado son fixtures.
- `vitest run tests/duel-session.test.ts` 5/5. Dos Chaos completos del adaptador con igualdad al final de cada tiro, saque superior a tres segundos, evento simulado de cuatro segundos, comandos inválidos y restauración en el segundo asiento.
