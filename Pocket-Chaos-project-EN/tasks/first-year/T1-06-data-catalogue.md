# T1-06 · Ability catalogue as data

| Field | Value |
|---|---|
| Level | First year |
| Milestone | H5 |
| Size | S |
| Mentor | Owner of T2-15 |
| Requirements | FR-10, FR-11, FR-12 |
| Assigned to | |

## What you'll do
Turn the whole catalogue from [docs/04 §7](../../docs/04-rules-and-design.md) into **data** the engine can read, with the texts the player sees.

## Guided steps
1. With your mentor, define the TypeScript type for an entry, for example:
   ```ts
   interface CatalogEntry { id: string; kind: 'ball'|'amulet'|'card'; name: string;
     description: string; rarity: 'common'|'rare'|'epic'|'legendary'; price?: number;
     icon: string; unlock?: { counter: string; value: number }; params: Record<string, number> }
   ```
2. Create `abilities/catalog.ts` with every ball, amulet and card.
3. Write **short, clear** descriptions (15 words at most) using concrete numbers: "×3 to the shot in which it drops", not "triples it quite a bit".
4. Write a test that checks there are no duplicate IDs, that everything purchasable has a price and that every amulet has an unlock condition.
5. Propose 3 new original cards (just the data and description) for the team to consider.

## Acceptance criteria
- [ ] Every entry from docs/04 §7 is included.
- [ ] The validation test passes.
- [ ] A teammate who doesn't know the game understands each description (try it with 2 people).
