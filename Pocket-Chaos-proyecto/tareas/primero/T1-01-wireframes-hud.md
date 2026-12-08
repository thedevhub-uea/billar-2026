# T1-01 · Wireframes y HUD con datos simulados

| Campo | Valor |
|---|---|
| Nivel | 1º |
| Hito | H0–H2 |
| Tamaño | M |
| Mentor | Responsable de T2-09 |
| Depende de | Nada para empezar (trabajas con datos falsos) |
| Requisitos | RF-28, RNF-09, HU-09 |
| Asignado a | |

## ¿Qué vas a hacer?
Diseñar y programar en React el **HUD**: la información que se ve encima de la mesa mientras se juega.

## Qué debe mostrar el HUD
- Ronda actual y objetivo, con una barra de progreso de la puntuación hacia el objetivo.
- Tiros restantes, representados como iconos.
- Racha activa: el último número y el factor (por ejemplo, "Racha ×1,4").
- Desglose del último tiro: **puntos × multi = total**, animado.
- Monedas.
- Amuletos equipados (3 ranuras) y cartas en mano (2).
- Botón de cambio de vista 2D/3D y botón de pausa.

## Pasos guiados
1. Lee [docs/04](../../docs/04-reglas-y-diseno.md) §3 para entender qué significa cada dato.
2. Dibuja 2 bocetos en papel o en Excalidraw/Penpot (gratis): uno para pantalla ancha y otro para 4:3. Enséñaselos a tu mentor.
3. Crea `ui/hud/` con componentes pequeños: `<RoundGoal>`, `<ShotsLeft>`, `<StreakMeter>`, `<ScoreBreakdown>`, `<Coins>`, `<AmuletSlots>` y `<CardHand>`.
4. Crea `ui/hud/mockRunState.ts` con un `RunState` inventado (el tipo está en `packages/shared`).
5. Haz una página de prueba `/dev/hud` en la que unos botones cambien los datos falsos ("simular doblete", "romper racha"…).
6. Añade la animación del desglose: primero aparecen los puntos, luego el multi, y el total sube contando.

## Criterios de aceptación
- [ ] El HUD no tapa ninguna tronera (compruébalo sobre una captura de la mesa).
- [ ] Los números usan cifras tabulares, y el contraste es de al menos 4,5:1 (compruébalo con un *contrast checker*).
- [ ] Todo funciona solo con datos falsos. Después, el mentor lo conecta al store real.
- [ ] Hay un test de componente (Vitest + Testing Library) para `<ScoreBreakdown>`.

## Aprenderás
Componentes React, props, estado, CSS y testing de componentes.

## Uso de IA
Pide ayuda para el CSS y las animaciones, pero **escribe tú los componentes** y entiende cada línea.
