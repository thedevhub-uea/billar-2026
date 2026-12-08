# T1-03 · Sounds and audio manager

| Field | Value |
|---|---|
| Level | First year |
| Milestone | H4 |
| Size | M |
| Mentor | Owner of T2-13 |
| Requirements | FR-04, US-12, NFR-16 |
| Assigned to | |

## What you'll do
Make the game **sound good**. It's one of the things that matters most for a shot to "feel" right.

## Sound list
| Event | Sound | Notes |
|---|---|---|
| `ball_collision` | Ball click | Volume by speed |
| `cushion_hit` | Dull cushion thud | Volume by speed |
| Cue strike | "Tock" | By power |
| `ball_potted` | Ball dropping into the pocket | **Rises one semitone** with each streak ball |
| `pocket_rattle` | Metallic rattle | For "Close!" |
| Double or triple | Rising chord | |
| Chaos Clear / round won | Short fanfare | |
| Foul | Short low tone | |
| Interface | Click and purchase | |

## Guided steps
1. Find **CC0**-licensed sounds (for example, freesound.org filtered by CC0, or Kenney.nl) or record your own. Log each one in `assets/audio/LICENCES.md` (file, author, URL, licence).
2. Convert them to short `.ogg` and `.mp3` files (under 100 KB each) with Audacity.
3. Build `audio/AudioManager.ts` with the Web Audio API: loading, `play(name, { volume, pitch })`, a maximum of 8 simultaneous sounds, and music and effects volumes from the settings.
4. Add a random ±6% pitch variation so it doesn't sound repetitive.
5. Subscribe to the event bus (your mentor will show you how) and play each event.
6. A `/dev/audio` page with one button per sound.

## Acceptance criteria
- [ ] Every sound has its licence recorded.
- [ ] A 1→2→3→4 streak sounds like a rising scale.
- [ ] With volume at 0 nothing plays, and the setting is kept after reloading.
- [ ] No clicks or cut-offs with 15 balls colliding at once.
