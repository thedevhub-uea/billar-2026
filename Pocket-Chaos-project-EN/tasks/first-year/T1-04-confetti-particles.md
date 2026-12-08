# T1-04 · Confetti and particles

| Field | Value |
|---|---|
| Level | First year |
| Milestone | H4 |
| Size | M |
| Mentor | Owner of T2-06 or T2-13 |
| Requirements | FR-05, US-13, NFR-08 |
| Assigned to | |

## What you'll do
The celebration effects: what gives the player the "dopamine hit".

## Effects
| Effect | When |
|---|---|
| Colour ripple at the pocket | Every `ball_potted` |
| Floating number "+150" | Every potted ball |
| Trail behind the ball | During slow motion |
| Sparks | Double or more |
| Full-screen **confetti** | Last ball on the table and Chaos Clear |
| "Close!" text | `pocket_rattle` |

## Guided steps
1. Start with **confetti on a 2D canvas** over the game. It's independent of Three.js and easier. Each piece of paper is an object with position, velocity, rotation and colour, and gravity is applied every frame.
2. Build the floating numbers with HTML and CSS: an absolutely positioned `div` that rises and fades.
3. With your mentor, build the ripple and sparks inside Three.js (sprites or `Points`).
4. Use the palette colours from the [art direction](../../../Pocket-Chaos-docs/pocket-chaos-docs/docs/07-direccion-artistica.md) (in Spanish).
5. Respect the effect-intensity setting and `prefers-reduced-motion`: fewer particles or none.

## Acceptance criteria
- [ ] Confetti doesn't drop FPS below 55 on the reference machine.
- [ ] With effects off, the information still gets through (for example, the floating number stays, without animation).
- [ ] There's a `/dev/fx` page with buttons to trigger each effect.
