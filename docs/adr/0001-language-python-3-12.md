---
Status: Accepted
Date: 2026-04-12
---

# ADR 0001: Use Python 3.12 as the implementation language

## Context
Shuffalo is a word-puzzle engine. The dominant operations are:

- Dictionary lookup by anagram signature (sorted-letter bucketing).
- Recursive search with backtracking to construct legal word chains.
- Set / subset operations over small letter bags.

These are idiomatic one-liners in Python. The standard library alone covers `collections.defaultdict`, `itertools`, `pathlib`, and string manipulation. There is no performance requirement that Python cannot meet for a <500k-word dictionary.

## Decision
Target **Python 3.12**. No third-party runtime dependencies are required by the engine itself. Test-only dependencies are recorded in ADR 0002.

## Consequences
- Contributors need Python 3.12 available locally; CI pins to 3.12.
- If a UI (web or native) is added later, it is a separate concern with its own ADR; the engine remains pure Python with no runtime deps.
- Performance is adequate for expected inputs. If future scale demands it, hot paths can be optimized or rewritten; this ADR should be superseded then.
