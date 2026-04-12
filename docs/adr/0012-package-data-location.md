---
Status: Accepted
Date: 2026-04-12
---

# ADR 0012: `words_alpha.txt` lives inside the installable package

## Context
[ADR 0003](0003-word-list-source.md) vendored `words_alpha.txt` at the repo-root path `data/words_alpha.txt`. That works for tests and for code running from a source checkout, but it falls over the moment someone `pip install`s Shuffalo (editable or wheel): the file is not inside the package, so an installed `shuffalo` command has no portable way to find it.

The CLI (issue #8) needs to load the dictionary at startup. Making the CLI robust to how it was installed is the forcing function.

Options considered:

- **A.** Keep `data/` at repo root; CLI locates it via `Path(__file__).parent.parent.parent / "data"`. Fragile — breaks for wheel installs, assumes a specific relative layout.
- **B.** Move the file under the package (`src/shuffalo/data/words_alpha.txt`) and declare it as package data; load via `importlib.resources.files("shuffalo") / "data" / "words_alpha.txt"`. Portable across editable and wheel installs.
- **C.** Download `words_alpha.txt` lazily from a pinned URL on first run. Requires network and a caching strategy; reverses ADR 0003's vendoring decision.

## Decision
Option **B**. Move the file to `src/shuffalo/data/words_alpha.txt` and mark it as package data in `pyproject.toml`. Expose `shuffalo.dictionary.load_default_index()` that loads it via `importlib.resources`.

This **refines** (does not supersede) ADR 0003 — the vendoring decision stands; only the in-repo location changes.

## Consequences
- The 4 MB dictionary ships inside the wheel. Acceptable — the package has no other runtime deps, so total install is still small.
- `load_index(path)` keeps its injected-path API for tests and custom dictionaries.
- Test fixtures should continue to use `tmp_path` with small curated lists; only the smoke test for `load_default_index` actually touches the 4 MB file.
- Anyone who previously referenced the repo-root `data/` path (scripts, docs) needs updating. Grep for `data/words_alpha.txt` when enacting.
