# T1-05 · Procedural ball textures

| Field | Value |
|---|---|
| Level | First year |
| Milestone | H2 |
| Size | S |
| Mentor | Owner of T2-06 |
| Requirements | NFR-08 |
| Assigned to | |

## What you'll do
Generate each ball's texture (colour, stripe and number) **in code** instead of using images. That avoids licensing problems and looks sharp.

## Guided steps
1. Create `render/ballTexture.ts` with a function `createBallTexture(number, options) → HTMLCanvasElement`.
2. The canvas is a 2:1 rectangle (for example, 512×256), because it wraps around the sphere (*equirectangular* projection).
3. Balls 1–8 are solids: fully coloured with a white circle and the number. Balls 9–15 are stripes: white with a coloured horizontal band in the middle.
4. Draw the number **twice** (on both sides) so it's always visible.
5. Use the standard colours (1 yellow, 2 blue, 3 red, 4 purple, 5 orange, 6 green, 7 maroon, 8 black).
6. Add a variant for **special balls**: a pattern or icon in addition to the colour (for example, lightning bolts for the Explosive ball). They're never distinguished by colour alone.
7. A `/dev/balls` page showing all 16 balls spinning.

## Acceptance criteria
- [ ] The number is readable on every ball, including from the top-down view.
- [ ] The number isn't distorted at the poles (if it is, place it on the equator).
- [ ] The 8 special balls can be told apart in greyscale.
