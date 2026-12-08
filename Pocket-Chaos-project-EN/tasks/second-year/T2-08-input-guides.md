# T2-08 · Shot input and difficulty guides

| Field | Value |
|---|---|
| Level | Second year |
| Milestone | H2 |
| Size | M |
| Depends on | T2-04, T2-06 |
| Requirements | FR-03, FR-14, FR-15, FR-16, US-01, US-02, US-04, US-05 |
| Assigned to | |
| Reviewer | |

## Deliverables
- **Aiming** with the mouse in both views (raycast against the table plane). Fine adjustment with `Shift` or the arrow keys.
- **Power:** hold to charge, release to shoot. Visible bar; `Esc` cancels.
- **Spin:** circular contact-point selector (WASD keyboard control in fine mode).
- **Ball in hand:** drag the cue ball with validation (it can't overlap another ball or leave the cloth).
- **Guides:** on Easy, the cue ball up to first contact, its bounce and the object ball's direction. On Normal, the cue ball up to first contact. On Hard, nothing. Calculated with a geometric raycast (or a short simulation) **without affecting physics**.
- Basic touch support (optional, non-blocking).

## Acceptance criteria
- [ ] You can't shoot in any state other than `aiming` or `charging`.
- [ ] The Easy guide matches the real trajectory on shots without spin (tolerance of about 2 cm).
- [ ] There's an E2E test: aim, charge and release fires a shot.
