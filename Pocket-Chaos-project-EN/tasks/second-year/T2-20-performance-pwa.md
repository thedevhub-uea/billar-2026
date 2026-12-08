# T2-20 · Performance, graphics quality and PWA

| Field | Value |
|---|---|
| Level | Second year |
| Milestone | H8 |
| Size | M |
| Depends on | T2-06 |
| Mentor for | T1-11 |
| Requirements | NFR-03, NFR-10, NFR-11, NFR-19, NFR-20 |
| Assigned to | |
| Reviewer | |

## Deliverables
- Automatic quality: detects the device, measures FPS and lowers quality step by step (shadows → antialiasing → resolution).
- Recovery from WebGL context loss without losing the game.
- PWA: manifest, service worker that precaches all assets, and icons from T1-12. No CDNs at runtime.
- Optimisation: texture compression, *code splitting* of menus and a bundle-size budget in CI.
- Documented measurements on 3 classroom machines and 1 old laptop.

## Acceptance criteria
- [ ] After the first load, the game works in airplane mode.
- [ ] First playable frame in 5 s or less (Lighthouse or own measurement).
- [ ] A report of FPS per machine and quality level in `docs/`.
