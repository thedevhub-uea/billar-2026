# T2-01 · Repository, tooling and CI

| Field | Value |
|---|---|
| Level | Second year |
| Milestone | H0 |
| Size | S |
| Depends on | — |
| Blocks | Every task |
| Requirements | NFR-05, NFR-06, NFR-13, NFR-17 |
| Assigned to | |
| Reviewer | |

## Context
This is the project's first task. Nobody can start without it. It defines how code is installed, run and checked.

## Goal
Create a monorepo with the structure in [docs/05](../../docs/05-architecture-and-contracts.md), quality tooling and CI on GitHub Actions.

## Deliverables
- pnpm-workspaces monorepo: `apps/web` (Vite + React + strict TS) and `packages/shared`.
- Empty folders with a `README.md` for each module in `apps/web/src/`.
- ESLint + Prettier. `no-restricted-imports` rule: `physics/`, `rules/`, `scoring/`, `run/`, `abilities/` and `ai/` may not import `react` or `three`, or use the DOM.
- Vitest with coverage and Playwright with a smoke test ("the page loads").
- CI workflow: lint, typecheck, tests and build on every PR. `main` branch protection: green CI and 1 review.
- Issue and PR templates, `CONTRIBUTING.md` (branches, conventional commits) and `.env.example`.
- Secret scanning (for example, gitleaks) in CI.
- `pnpm dev`, `pnpm test`, `pnpm lint` and `pnpm build` scripts, and a root README with real installation steps.

## Acceptance criteria
- [ ] A teammate clones the repository, runs `pnpm install && pnpm dev` and sees a page in under 5 minutes by following the README.
- [ ] A PR that imports `three` inside `physics/` fails lint.
- [ ] A PR with a broken test can't be merged.
- [ ] CI takes less than 5 minutes.

## Tips
- Ask AI for the base workflow, but check versions and permissions (`permissions: contents: read`).
- Don't add dependencies nobody uses yet (Dexie, Django…). Each task adds its own.
