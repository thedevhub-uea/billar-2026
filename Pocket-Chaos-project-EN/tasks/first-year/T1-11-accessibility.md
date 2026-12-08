# T1-11 · Accessibility and contrast review

| Field | Value |
|---|---|
| Level | First year |
| Milestone | H8 (review can start from H2) |
| Size | S |
| Mentor | Owner of T2-20 |
| Requirements | NFR-08, NFR-09, US-28 |
| Assigned to | |

## What you'll do
Be the person who checks that **everyone** can play the game.

## Checklist
- [ ] Contrast of all HUD and menu text at least 4.5:1 (WebAIM Contrast Checker).
- [ ] Nothing is distinguished by colour alone: rarities, special balls, fouls, bosses. Check with a colour-blindness simulator (DevTools → Rendering → Emulate vision deficiencies).
- [ ] `prefers-reduced-motion` turns off the cinematic camera, screen shake and intense confetti.
- [ ] No more than 3 flashes per second.
- [ ] All menus work with the keyboard and have a visible focus.
- [ ] Buttons have text or an `aria-label`.
- [ ] Important sounds (foul, "Close!") have captions or text.
- [ ] Minimum font size of 14 px. There's a "large text" option.

## Deliverables
- A `docs/accessibility.md` report with screenshots, issues found and their status.
- GitHub issues opened for each problem (and fix the simple ones yourself, such as CSS or labels).

## Acceptance criteria
- [ ] The checklist is complete and every failure has an issue.
- [ ] Lighthouse gives an accessibility score of 90 or more on the menus.
