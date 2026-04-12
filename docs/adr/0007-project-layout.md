---
Status: Accepted
Date: 2026-04-12
---

# ADR 0007: Project layout

## Context
A predictable layout reduces cognitive load and makes packaging, testing, and CI straightforward. The `src/` layout is the current Python community default because it prevents the test suite from accidentally importing the package from the repo root instead of the installed copy.

## Decision

```
shuffalo/
├── data/
│   └── words_alpha.txt          # vendored dictionary (ADR 0003)
├── docs/
│   └── adr/                     # architecture decision records
├── src/
│   └── shuffalo/                # importable package
│       └── __init__.py
├── tests/                       # pytest suite, mirrors src/shuffalo
├── pyproject.toml
├── README.md
└── .github/
    └── workflows/               # CI (added separately)
```

## Consequences
- Editable install (`pip install -e '.[dev]'`) is how developers run tests.
- Tests import `from shuffalo import ...`; no relative paths.
- CI installs the package before running pytest.
