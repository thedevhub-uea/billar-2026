# 🎨 Style guide · Pocket Chaos

[Español](guia-de-estilo.md)

Maintained by group 7 (art, sound and effects). It records the visual and audio decisions shared across the game. Items marked **provisional** will be settled in later PRs.

## 1. Principles

1. **Readable before flashy.** No effect may cover the table, the cue ball or the aim guide once the next aim begins.
2. **Never colour alone, never sound alone.** Every important piece of information also has a shape, number, icon or text (RNF-08).
3. **Intensity grows with the reward.** One ball, double, triple, four or more and Chaos Clear get increasingly strong responses ([rules, section 6](04-reglas-y-diseno.en.md)).
4. **Failing does not punish.** Fouls sound short and low, never harsh.
5. **Lightweight.** Whatever code can generate (UI sounds, particles) is not downloaded.

## 2. Logo (provisional)

Two marks currently coexist: the triangle with three balls in the UI (`src/reality/ui/icons.ts`) and the 8-ball favicon (`public/icons/favicon.svg`). They will be unified.

The final version must be recognisable at 16 × 16 and 32 × 32 px (acceptance criterion), work in one colour without gradients or text (SVG text changes font per system), keep a clear space of 10 % of its side, and ship its SVG source in `assets/icons/` with PWA exports in `public/icons/`.

## 3. Palette

### 3.1 Interface (current values)

Contrast measured with the WCAG 2.x formula against the opaque glass panel (`#131515`) and the PWA background (`#0b1a12`). AA requires 4.5:1 for normal text and 3:1 for graphics.

| Token | Value | Use | Panel | Background | Result |
|---|---|---|---:|---:|---|
| `--ink` | `#f8f6f1` | Main text | 16.97 | 16.61 | AA ✓ |
| `--mute` | `#c5c6c3` | Secondary text | 10.68 | 10.45 | AA ✓ |
| `--gold` | `#edc580` | Accent, active controls | 11.26 | 11.02 | AA ✓ |
| — | `#8c8a83` | Dimmed text | 5.30 | 5.19 | AA ✓ (narrow) |
| — | `#c13a21` | Spin selector dot | 3.40 | 3.33 | Graphics only (3:1 ✓). **Not for text** |

### 3.2 Proposed game tokens (provisional)

| Token | Value | Use | Contrast on panel |
|---|---|---|---:|
| `--danger` | `#ff8a70` | Fouls and warnings (with icon) | 7.96 |
| `--info` | `#7fe3ff` | Cue guide, information | 12.51 |
| `--reward` | `#ffc94d` | Points, coins | 11.97 |
| `--success` | `#6fdc8c` | Round won | 10.73 |

They will become CSS variables and TS constants in a later PR.

### 3.3 Balls

Standard pool colours live in `src/render/table-theme.ts`. Balls 9 to 15 use the colour of (n − 8) on a white ball with a band. The number is painted twice on the equator.

The eight base colours were simulated with the Machado (2009) matrices at severity 1.0 and the ΔE (CIE76) distance measured for every pair. The three closest pairs were:

| Simulation | Closest pairs (ΔE) |
|---|---|
| Protanopia | 3–6 (13.8), 2–4 (16.8), 7–8 (20.3) |
| Deuteranopia | 6–7 (18.2), 1–5 (19.6), 3–5 (22.4) |
| Tritanopia | 3–5 (21.6), 2–6 (23.7), 4–8 (29.5) |

All remain distinct, but 3 and 6 are close under protanopia. **The visible number is therefore mandatory**, and special balls carry their own shape or pattern, not just a colour. Simulator screenshots will be added in the accessibility review.

## 4. Typography (provisional)

The UI currently uses system fonts (`'Helvetica Neue', Arial, sans-serif`) with tabular figures. Any custom font must use a licence allowing commercial use and redistribution such as OFL 1.1, be self-hosted as `woff2` (no CDN, RNF-11), be registered in `assets/licenses.json` and offer tabular figures for scoreboards.

## 5. Icons

24 × 24 SVG, 1.75 px stroke, round caps (as in `src/reality/ui/icons.ts`), understandable in one colour. Rarities differ by shape as well as colour: common ●, rare ◆, epic ★, legendary ✦ (provisional).

## 6. Sound

- UI and combos: Web Audio synthesis whenever possible.
- Recorded samples only where real texture matters (cue, pocket): CC0 or CC-BY, 50 KB at most, `.ogg` with an `.m4a` fallback.
- Each ball in a streak climbs one step of the **pentatonic scale** (C D E G A). The rules also mention a semitone; the pentatonic scale is followed and the contradiction will be noted in the audio PR.
- Separate buses: effects, interface, music and ambience, each with its own volume.

## 7. Motion and flashes

Respect `prefers-reduced-motion` (no camera moves or shake, less confetti). Never more than three flashes per second, and take care with large red flashes. Effects can be set to off, low or full in the settings.

## 8. Files

English kebab-case names (`ball-08.webp`, `pocket-hit.ogg`, `boss-banker.svg`). Sources in `assets/{balls,icons,sounds,music,effects}/`, game files in `public/`. Register each file in [`assets/licenses.json`](../assets/licenses.json) when adding it ([instructions](../assets/README.md)).
