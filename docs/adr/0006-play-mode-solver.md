---
Status: Accepted
Date: 2026-04-12
---

# ADR 0006: Play mode — subset-signature solver

## Context
Play mode receives a bag of letters and a target length, and must return the dictionary words that can be formed using each letter at most once.

## Decision
Enumerate combinations of the bag at the target length, compute the signature of each combination, and return the union of dictionary words whose signature matches — deduplicated.

```python
solve(bag: str, target_length: int) -> list[str]
```

## Consequences
- Correct by construction: the result is exactly the set of dictionary words that are subset-anagrams of the bag at the requested length.
- Performance: `C(bag_len, target_len)` signatures computed per query. For Shuffalo's small bags (≤9 letters), this is trivial.
- A hint API (reveal one letter of a valid answer) can reuse this primitive without duplicating logic.
