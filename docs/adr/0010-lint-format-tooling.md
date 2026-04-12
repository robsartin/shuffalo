---
Status: Accepted
Date: 2026-04-12
---

# ADR 0010: Lint and format with Ruff

## Context
CI needs a static-quality gate before `pytest` (issue #4). The mainstream Python options are:

- **Ruff** — single Rust-based tool that does lint, import-sorting, and formatting. Fast, minimal config, one dev dependency.
- **black + flake8 (+ isort)** — the historical standard. More mature rule set and broader community awareness, but three tools to install and configure.
- **pylint** — strongest rule set but slow and opinionated; overkill for a small codebase.

For a solo project at this size, the dominant cost is configuration churn and CI time, not rule coverage. Ruff minimizes both.

## Decision
Use **Ruff** for both linting and formatting.

Configuration in `pyproject.toml`:

- `line-length = 100`.
- `target-version = "py312"`.
- Rule selection: `E`, `F`, `I`, `UP`, `B` (pycodestyle, pyflakes, isort, pyupgrade, bugbear). Everything else off unless it pays for itself.

CI runs, in order:

1. `ruff check .` — lint must pass.
2. `ruff format --check .` — formatting must be consistent.
3. `pytest` — tests pass and coverage ≥ 80%.

## Consequences
- `ruff` is added to `[project.optional-dependencies].dev`.
- Contributors can autofix locally with `ruff check --fix .` and `ruff format .`.
- If a rule proves counterproductive, disable it in `pyproject.toml` and leave a comment explaining why, rather than rewriting code to satisfy it.
- Swapping to a different tool later is a straightforward ADR update — the existing codebase isn't deeply coupled to any single linter.
