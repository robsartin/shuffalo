---
Status: Accepted
Date: 2026-04-12
---

# ADR 0016: Frontend stack — React via Vite

## Context
[ADR 0015](0015-web-ui-architecture.md) sets the backend as FastAPI. The frontend is the separate SPA. Options considered:

- **Vanilla HTML + JS** — zero build, one file. Fine for a static page, but the letter-wheel widget needs DOM state per letter and drag/reshuffle behavior. That tips fast into manual listener bookkeeping.
- **React via Vite** — component model, dev HMR, big ecosystem for widgets. Build step is minimal with Vite (no webpack config).
- **Svelte / Solid / htmx** — smaller bundles, but less broadly known. Not worth the learning-curve tax on a project of this size.

User picked React.

## Decision
**React 18+ via Vite**, TypeScript.

- Frontend lives at `web/` at the repo root (separate from the Python package).
- `web/package.json` has the frontend deps; no npm workspace magic.
- Dev: `npm run dev` (Vite) + `uvicorn` in parallel. Vite proxies `/api/*` to the backend.
- Build: `npm run build` produces static assets; serving them in production is out of scope for this PR (see "Out of scope" below).
- Unit tests: **Vitest** (Vite's native test runner) for component logic. Later, an E2E test (Playwright) covers a real game round against the real backend.

## Consequences
- A second toolchain is introduced (Node). Documented in README and CI.
- React's virtual DOM makes the letter-wheel interactions natural: one component per letter, state lifted to the game view.
- TypeScript catches API-shape mistakes; we can share types via a small `shared/` schema if it proves useful.
- CI gets a frontend job: `npm ci && npm run lint && npm run test` in `web/`.
- A future switch to another framework would be a new ADR superseding this one. No engine code depends on the frontend.

## Out of scope for this ADR
- Production deployment (static host vs. serving from FastAPI): separate ADR when we actually deploy.
- Styling system (raw CSS, CSS modules, Tailwind): left to the PR and revisited if opinions diverge.
