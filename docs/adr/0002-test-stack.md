---
Status: Accepted
Date: 2026-04-12
---

# ADR 0002: Test stack — pytest + pytest-cov + hypothesis

## Context
The project uses pure TDD: one failing test drives every piece of implementation code. The test stack must support:

- Fast, low-ceremony unit tests.
- Parameterization (many input variations per test).
- Coverage measurement and enforcement (see ADR 0009).
- Property-based testing for algorithmic invariants. The anagram engine especially benefits — "every solver result is a subset-anagram of the input bag of the requested length" is a property, not a point-check.

## Decision
- **pytest** as the test runner.
- **pytest-cov** for coverage measurement.
- **hypothesis** for property-based tests, used where invariants exist.
- **No mocking library.** The engine is pure functions over in-memory data; mocks would be an anti-pattern here.

## Consequences
- `pyproject.toml` declares these under `[project.optional-dependencies].dev`.
- Tests live in `tests/` mirroring `src/shuffalo/`.
- Property-based tests use `@given`; Hypothesis budgets are controlled via `conftest.py` as needed.
