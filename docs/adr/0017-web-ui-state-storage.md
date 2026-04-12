---
Status: Accepted
Date: 2026-04-12
---

# ADR 0017: Game-state storage — in-memory per-process

## Context
The backend from [ADR 0015](0015-web-ui-architecture.md) needs to remember an active game (current bag, round, hints used) between requests. Options:

- **i. In-memory dict on the backend process** — `{game_id: GameState}`.
- **ii. Signed session cookie** — round-trip state to the client each request.
- **iii. External store (Redis, SQLite)** — persistent across restarts; can scale horizontally.

For the MVP a single local `uvicorn` process is the deployment target. Games are short-lived (< 10 minutes). Durability isn't a requirement yet.

## Decision
**Option i: in-memory dict per backend process.**

- Game state keyed by UUID; returned from `POST /games`.
- Dict is created at app startup; lost on restart.
- Game record includes: bag, round, hints_used, rng (for reproducibility), created_at.
- A small janitor removes games older than a fixed TTL (e.g. 2 hours) on each request to keep memory bounded.

## Consequences
- **Simple.** No new infra dependency; no serialization concerns.
- **Non-durable.** If `uvicorn` restarts, active games are lost. Acceptable for MVP — a player simply starts a new game.
- **Single-process only.** Multiple `uvicorn` workers would each have their own dict and routing would need to be sticky. For now we explicitly run with `--workers 1`.
- **Upgrade path is local.** If durability becomes a real requirement, swap the dict for an abstraction over Redis/SQLite behind the same interface. No API-shape change required.
