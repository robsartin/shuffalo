---
Status: Accepted
Date: 2026-04-12
---

# ADR 0005: Create mode — DFS with backtracking

## Context
Create mode builds a legal Shuffalo chain: a 4-letter word whose letters + one new letter yield a 5-letter anagram, whose letters + one new letter yield a 6-letter anagram, continuing through 8 (core) and optionally 9 (bonus). Not every 4-letter seed reaches length 9; the search space needs exploration with backtracking.

## Decision
Recursive DFS keyed on the current letter bag (as a sorted signature). At each depth:

1. Try each letter `a`–`z` not already in the bag.
2. If `(bag + letter)` has at least one dictionary word of that length, recurse.
3. Cache visited bag-signatures within a single search to avoid redundant work.

Expose the algorithm behind a clean interface:

```python
build_chain(seed: str) -> list[str] | None
```

## Consequences
- Deterministic given a seed; randomization is an orthogonal concern applied at the seed-selection layer.
- Can short-circuit as soon as a full chain is found, or exhaustively enumerate all chains for a given seed.
- The algorithm is replaceable behind the interface; a later heuristic-guided or parallel search can supersede this ADR.
