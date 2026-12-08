# T2-18 · Backend Django y API

| Campo | Valor |
|---|---|
| Nivel | 2º |
| Hito | H7 (se puede empezar antes) |
| Tamaño | L |
| Depende de | T2-02 |
| Bloquea | T2-19, T2-21 |
| Requisitos | RF-18, RF-21, RNF-12, RNF-15, HU-24, HU-29 |
| Asignado a | |
| Revisor | |

## Entregables
- Proyecto Django + DRF en `backend/`, con SQLite en desarrollo y PostgreSQL en producción (configurable por `.env`).
- Apps: `accounts` (registro, login por sesión, CSRF, borrado de cuenta), `progress` (desbloqueos, contadores, récords) y `runs` (runs finalizadas con su registro compacto de tiros).
- **Ledger** de Fichas: cada movimiento se registra (ganada por run, gastada en desbloqueo) y el saldo se calcula a partir de él: el servidor nunca acepta un "saldo" enviado por el cliente.
- Endpoints de [docs/05 §7](../../docs/05-arquitectura-y-contratos.md), con un esquema OpenAPI (drf-spectacular).
- Límite de peticiones, validación de tamaños e idempotencia (`Idempotency-Key`).
- Panel de administración para usuarios y runs.
- Tests con Pytest y CI ampliada a Python.

## Criterios de aceptación
- [ ] Un usuario no puede leer ni escribir el progreso de otro (test).
- [ ] Repetir un `POST /runs/{id}/finish` con la misma clave no duplica nada.
- [ ] `docker compose up` (opcional) o los pasos del README levantan la API en local.
