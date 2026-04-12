---
Status: Accepted
Date: 2026-04-12
---

# ADR 0009: 80% line coverage floor

## Context
Pure TDD should produce naturally high coverage: implementation exists only to satisfy a test. A coverage floor automatically catches the case where that discipline slips — code sneaks in without a driving test.

## Decision
- `pytest-cov` is configured in `pyproject.toml` with `--cov=src --cov-fail-under=80`.
- CI runs the same command; the job becomes a required status check on `main`, updating ADR 0008.
- 80% is the *floor*, not the target. The TDD workflow aims for 100% of justified lines; the 20% margin absorbs CLI entrypoints, `__main__`, and similar edges without gaming coverage with low-value tests.

## Consequences
- A PR that drops coverage below 80% fails CI and cannot merge.
- Trivially coverable lines (getters, `__repr__`) are acceptable to exclude via `# pragma: no cover` where testing them would be ceremony without value.
- The floor can be raised in a future ADR once the codebase has settled.
- **Interaction with the bootstrap PR:** CI lands in a follow-up PR together with the first real failing test, because `pytest` exits with code 5 when zero tests are collected. The floor starts applying from that PR onward.
