# T2-21 · Deployment to the club server

| Field | Value |
|---|---|
| Level | Second year |
| Milestone | H8 |
| Size | M |
| Depends on | T2-18 |
| Requirements | NFR-12, NFR-13, NFR-16, NFR-18 |
| Assigned to | Someone with authorised access to the server |
| Reviewer | The club server administrator |

## Mandatory first step
Inventory of the server (CPU, RAM, disk, OS, Python, PostgreSQL and other club services) and **written authorisation** from the administrator. Nothing is deployed without it.

## Deliverables
- Nginx serves `dist/` and forwards `/api/` to Gunicorn. HTTPS with Let's Encrypt on the authorised subdomain.
- Dedicated system user and database, `DEBUG=False`, secrets out of Git, firewall, PostgreSQL not exposed to the Internet.
- systemd unit with memory and CPU limits, and rotated logs.
- Daily `pg_dump` backup and a documented **restore test**.
- Manual deployment workflow (approval) with *rollback* of the build and migrations.
- Licence manifest for dependencies (generated) and assets (from T1-12).

## Acceptance criteria
- [ ] Someone else can follow the `docs/deployment.md` guide.
- [ ] A backup has been restored on a clean machine.
