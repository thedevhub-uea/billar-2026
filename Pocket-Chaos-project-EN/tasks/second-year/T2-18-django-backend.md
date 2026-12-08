# T2-18 · Django backend and API

| Field | Value |
|---|---|
| Level | Second year |
| Milestone | H7 (can start earlier) |
| Size | L |
| Depends on | T2-02 |
| Blocks | T2-19, T2-21 |
| Requirements | FR-18, FR-21, NFR-12, NFR-15, US-24, US-29 |
| Assigned to | |
| Reviewer | |

## Deliverables
- Django + DRF project in `backend/`, with SQLite in development and PostgreSQL in production (configurable via `.env`).
- Apps: `accounts` (sign-up, session login, CSRF, account deletion), `progress` (unlocks, counters, records) and `runs` (finished runs with their compact shot log).
- Chips **ledger**: every movement is recorded (earned per run, spent on unlocks) and the balance is calculated from it.
- Endpoints from [docs/05 §7](../../docs/05-architecture-and-contracts.md), with an OpenAPI schema (drf-spectacular).
- Rate limiting, size validation and idempotency (`Idempotency-Key`).
- Admin panel for users and runs.
- Pytest tests and CI extended to Python.

## Acceptance criteria
- [ ] A user can't read or write another user's progress (test).
- [ ] Repeating a `POST /runs/{id}/finish` with the same key duplicates nothing.
- [ ] `docker compose up` (optional) or the README steps bring up the API locally.
