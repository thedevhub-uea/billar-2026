# Decision log

| ID | Decision | Status | Reason |
|---|---|---|---|
| D-01 | "Classic" = **9-ball** with pockets; carom stays as a future extension | Recommended, pending sponsor validation | Carom is almost a second game (different table, rules and AI). 9-ball naturally rewards numeric order |
| D-02 | The roguelike is **single-player** with a points target and limited shots. The CPU appears in Duel and as the boss in R10 and R20 | Recommended | If the CPU pots your balls, it destroys your combos. The Balatro model works because it's single-player |
| D-03 | Streak: the ball that starts a streak adds nothing; each +1 adds +0.2; the streak persists across shots; a foul breaks it | Recommended; **conflicts with the original example** | The example "1,2,5,6 count" isn't consistent: ball 1 counts as a start but ball 4 doesn't |
| D-04 | Chaos Clear requires at least 3 balls in the shot | Recommended | Otherwise potting the last ball would always be a WIN |
| D-05 | Only the potted object ball's cushions count | Recommended | Easier to read and rewards cushion shots |
| D-06 | Choose 1 of 3 cards | Recommended (expands requirement C) | Choosing creates strategy |
| D-07 | Economy: 3 base coins, +1 per unused shot, interest capped at +5, prices 3/5/8/12 | Starting values; tune with the balance simulator | Inspired by deckbuilding roguelikes |
| D-08 | Aids and CPU level are independent; records separated by difficulty | Recommended | Flexibility and fair comparisons |
| D-09 | No negative points for fouls | Recommended | Lowers frustration; the foul already costs a shot |
| D-10 | Backend postponed to H7; until then everything is saved locally | Recommended | Lowers risk; the game must be fun before it is synced |
| D-12 | Two currencies: Coins (per run, lost at the end) and Chips (permanent, synced) | Recommended | Meets FR-18 (keep coins) without permanent progress breaking run balance |
| D-11 | The team is 16 (10 second-year, 6 first-year); first-year tasks have a mentor | Confirmed | Information from the coordinator |

## Pending confirmation with the sponsor
1. Acceptance of D-03 (streak rule) over the original example.
2. Acceptance of D-01 (9-ball as "classic").
3. Club server resources: CPU, RAM, subdomain, available Python and PostgreSQL.

## Product policies under review · 2026-12-19

- D-18 (provisional). The default evaluator retains D-15. Live games and the CPU resolve an eight on the break as a loss to avoid an indefinite pause. A foul on the nine also loses. No calls. Apply D-13 and require a subsequent rail by any ball on a dry classic shot.
- D-19 (provisional). Chaos alternates six shots each. Highest total wins, including a draw on equal scores. Free object selection on a triangle, lowest first on a diamond. D-14 applies to both scores and D-17 to each shot. Chaos Clear wins Run rounds and triples points in duels without shortening the quota.
- D-20 (provisional). Retain §3.4 of 04. Boss encounters stop progression. Practice can skip to the next act without paying a boss reward. Proposal 08 remains unapproved. [Evidence, limitations and WPA comparison](duel/README.md).
