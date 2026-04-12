---
Status: Accepted
Date: 2026-04-12
---

# ADR 0018: 80% frontend coverage floor

## Context
[ADR 0009](0009-coverage-floor.md) set an 80% line+branch coverage floor on the Python side, enforced via `pytest-cov --cov-fail-under=80` in `pyproject.toml` and as part of the `ci` job. The backend sits at ~96%, well above the floor.

The frontend (`web/`, React + Vite + Vitest) has no equivalent gate. `npm test` runs the vitest suite without a coverage reporter; regressions in coverage would go unnoticed until someone ran it locally. Issue [#18](https://github.com/robsartin/shuffalo/issues/18) asks for symmetry.

## Decision
Mirror ADR 0009 on the frontend:

- Add **`@vitest/coverage-v8`** as a dev dependency in `web/package.json`.
- Configure Vitest (in `web/vite.config.ts`) with:
  ```ts
  coverage: {
    provider: "v8",
    reporter: ["text", "html"],
    thresholds: { lines: 80, branches: 80, functions: 80, statements: 80 },
    include: ["src/**/*.{ts,tsx}"],
    exclude: ["src/main.tsx", "src/test-setup.ts"],
  }
  ```
- Add a `test:coverage` script: `vitest --run --coverage`.
- CI's `web` job replaces `npm test -- --run` with `npm run test:coverage` and uploads the HTML report as an artifact, symmetric with the backend `coverage` artifact.
- README's Development section mentions `npm run test:coverage` alongside `pytest`.

The 80% number matches the backend for consistency. Raising it (to 90%, say) is a future ADR once the codebase has settled.

## Consequences
- **Regressions caught in CI.** Dropping frontend line/branch/function/statement coverage below 80% fails the `web` job, which blocks the PR once the `web` check is added to branch protection (a separate future ADR).
- **Slower CI by a few seconds.** v8 coverage instrumentation adds modest overhead; negligible for the current test count.
- **Artifact parity.** Both jobs upload coverage HTML; nothing new operationally.
- **Excluded files:** `main.tsx` is the app's `ReactDOM.createRoot(...)` bootstrap — not meaningfully testable without rendering the whole app. `test-setup.ts` is pure vitest/testing-library plumbing. Excluding them avoids gaming the number or testing ceremony for ceremony's sake.
