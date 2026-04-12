---
Status: Accepted
Date: 2026-04-12
---

# ADR 0015: Web UI architecture — FastAPI backend + SPA frontend

## Context
Issue [#15](https://github.com/robsartin/shuffalo/issues/15) wants a browser UI that mimics the New Yorker's Shuffalo. The engine is Python. Three ways to get the engine to the browser:

- **A.** FastAPI backend + a separate SPA frontend, talking via JSON.
- **B.** Run the engine in-browser via Pyodide (Python in WASM).
- **C.** Port the engine to TypeScript for a pure-frontend app.

Trade-offs:
- **A** keeps the engine canonical and reusable (already powers the CLI). Two processes in dev; one API surface to test. `httpx.TestClient` gives in-process backend tests.
- **B** avoids a backend but ships ~5 MB WASM + ~1.7 MB dictionary on first load. First-run latency is painful and Pyodide is a moving target.
- **C** is fastest in the browser but duplicates the engine — every future engine change would have to land in two languages, or the two would diverge.

## Decision
**Option A: FastAPI backend + SPA frontend, JSON API.**

API lives at `src/shuffalo/api/` and wraps the existing engine. Backend is a dev-server via `uvicorn shuffalo.api:app --reload`. Frontend stack is ADR 0016. Game-state storage is ADR 0017.

### Endpoints (initial)
- `POST /games` — start a game; returns `{game_id, bag, round}`.
- `POST /games/{id}/guess` — `{word}` → `{correct, next_bag?, round?, done?}`.
- `GET  /games/{id}/hint?index=N` — returns `{letter}` or 404 via `NoAnswerAvailableError`.
- `GET  /healthz` — dev-friendly liveness check.

## Consequences
- `fastapi`, `uvicorn`, `httpx` become dev dependencies (pinned to permissive lower bounds).
- Backend is testable end-to-end with `TestClient`; no browser needed for most of the test suite.
- CI extends to run the new tests — same job, bigger scope.
- Frontend can be swapped independently later (ADR 0016 can be superseded without touching the API).
- If Pyodide matures or a pure-static deployment becomes valuable, we revisit with a new ADR.
