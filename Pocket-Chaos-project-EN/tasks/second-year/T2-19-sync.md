# T2-19 · Client–server sync

| Field | Value |
|---|---|
| Level | Second year |
| Milestone | H7 |
| Size | M |
| Depends on | T2-17, T2-18 |
| Requirements | FR-18, FR-21, US-24 |
| Assigned to | |
| Reviewer | |

## Deliverables
- Login, sign-up and logout screens. Guest mode keeps working.
- Sync queue in IndexedDB: runs finished offline are sent when the network returns.
- Documented conflict policy: unlocks are merged (set union), records keep the maximum and runs are identified by UUID.
- "Link guest to account" option that uploads local progress once.
- Sync status indicator in the menu.

## Acceptance criteria
- [ ] Play offline and then connect: progress appears in another browser.
- [ ] An E2E test with the server down shows that the game doesn't hang.
