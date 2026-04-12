# Architecture Decision Records

Every non-trivial design decision for Shuffalo lives here as a numbered MADR-style file.

## Format

```
---
Status: Proposed | Accepted | Superseded by ADR-XXXX
Date: YYYY-MM-DD
---

# ADR NNNN: <short title>

## Context
Why this decision needs to be made, and what forces are at play.

## Decision
What we decided, stated affirmatively.

## Consequences
What becomes easier, harder, or different as a result.
```

## Index

- [0001 — Language: Python 3.12](0001-language-python-3-12.md)
- [0002 — Test stack: pytest + pytest-cov + hypothesis](0002-test-stack.md)
- [0003 — Word-list source: vendored words_alpha.txt](0003-word-list-source.md) *(superseded by 0013 for the source choice)*
- [0004 — Anagram signature index](0004-anagram-signature-index.md)
- [0005 — Create mode: DFS with backtracking](0005-create-mode-dfs.md) *(superseded by 0014 for the algorithm)*
- [0006 — Play mode: subset-signature solver](0006-play-mode-solver.md)
- [0007 — Project layout](0007-project-layout.md)
- [0008 — Branch protection on main](0008-branch-protection.md)
- [0009 — 80% coverage floor](0009-coverage-floor.md)
- [0010 — Lint/format tooling: Ruff](0010-lint-format-tooling.md)
- [0011 — `ci` job is a required status check on `main`](0011-ci-required-status-check.md)
- [0012 — `words_alpha.txt` lives inside the installable package](0012-package-data-location.md)
- [0013 — Curated dictionary: switch to ENABLE](0013-word-list-enable.md)
- [0014 — Create mode: randomized walk with retries](0014-create-mode-randomized-retries.md)
- [0015 — Web UI architecture: FastAPI + SPA](0015-web-ui-architecture.md)
- [0016 — Frontend stack: React via Vite](0016-frontend-stack.md)
- [0017 — Game-state storage: in-memory per-process](0017-web-ui-state-storage.md)
- [0018 — 80% frontend coverage floor](0018-frontend-coverage-floor.md)

## Rules

- ADRs are immutable once Accepted. Change a decision by writing a new ADR that supersedes the old one.
- The ADR is committed *before* the code that enacts it.
