# T2-02 · Contratos compartidos y bus de eventos

| Campo | Valor |
|---|---|
| Nivel | 2º |
| Hito | H0 |
| Tamaño | S |
| Depende de | T2-01 |
| Bloquea | T2-03, T2-06, T2-12, T2-18 y casi todo |
| Requisitos | RNF-05, RNF-07 |
| Asignado a | |
| Revisor | 2 revisores (uno de física y otro de render o UI) |

## Contexto
16 personas van a programar en paralelo. Los contratos (tipos y eventos) son el "idioma común". Si cambian sin avisar, todo se rompe.

## Objetivo
Implementar en `packages/shared` los tipos de [docs/05 §3](../../docs/05-arquitectura-y-contratos.md) y un bus de eventos tipado.

## Entregables
- Tipos `BallState`, `PhysicsState`, `TableGeometry`, `ShotInput`, `PhysicsEvent`, `ShotResult`, `RuleResult`, `ScoreBreakdown`, `RunState` y `SaveEnvelope`, con comentarios JSDoc (unidades incluidas).
- Constantes de mesa: medidas, radio de bola y coordenadas de las 6 troneras. Función `createRack('american' | 'nine', seed)`.
- `EventBus` tipado (`on`, `off`, `emit`) con un mapa de eventos de [docs/05 §4](../../docs/05-arquitectura-y-contratos.md).
- RNG con semilla (por ejemplo, mulberry32 o sfc32) en `shared/rng.ts`, con tests.
- **Fixtures** en JSON: 5 estados de mesa de ejemplo y 3 `ShotResult` simulados, para que UI y render trabajen sin física.
- `CHANGELOG` de contratos y versión `CONTRACT_VERSION`.

## Criterios de aceptación
- [ ] El tipado no tiene `any`.
- [ ] Con la misma semilla, el RNG da la misma secuencia (test).
- [ ] `createRack` coloca 15 o 9 bolas sin solaparse (test).
- [ ] Hay una presentación de 10 minutos al equipo explicando los contratos.

## Regla tras la entrega
Cualquier cambio en `packages/shared` necesita 2 revisiones y un aviso en el canal del club.
