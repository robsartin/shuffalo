---
Status: Accepted
Supersedes: ADR 0005 (algorithm; seed validation from 0005 stands)
Date: 2026-04-12
---

# ADR 0014: Create mode becomes a randomized walk with retries

## Context
[ADR 0005](0005-create-mode-dfs.md) specified a deterministic DFS with backtracking. It works — given a seed it always returns the same chain, or `None` if no chain exists. But two practical problems surfaced (see [#12](https://github.com/robsartin/shuffalo/issues/12)):

1. **No diversity.** Calling `build_chain` with the same seed twice gives the same chain. Players repeating the tool on the same seed see the same suggestion, which is dull.
2. **The DFS with `min(words)` anagram tiebreaks is arbitrary.** It produces a specific chain — not necessarily the most interesting one.

The user asked creator mode to "give up the current list of words and start over" when a chain can't reach length 9, with up to 1000 retries.

The natural read: each attempt is an independent random walk (no backtracking). If it dead-ends, we try again. Up to 1000 walks. This also yields diversity — different walks produce different chains.

## Decision
Replace the recursive backtracking DFS with a **randomized walk plus retry loop**:

```python
def build_chain(
    *,
    seed: str,
    index: dict[str, list[str]],
    max_length: int = 9,
    attempts: int = 1000,
    rng_seed: int | None = None,
) -> list[str] | None
```

- Each attempt is a random walk: at each depth, list the letters that extend the current bag to a valid dictionary word, pick one uniformly, pick a random word among that letter's anagram bucket.
- If a walk dead-ends (no valid next letter), discard the partial chain and try again.
- Return the first successful chain, or `None` after `attempts` failures.
- `rng_seed=int` makes a run reproducible. `rng_seed=None` uses a fresh `random.Random()` each call.
- Seed validation (length, alphabetic, in dictionary) from ADR 0005 is unchanged.

Default `attempts=1000` matches the user's ask. Callers that want the old single-attempt semantics can pass `attempts=1`.

## Consequences
- **Diversity.** Repeat calls with the same seed produce different chains (unless `rng_seed` is pinned).
- **Loss of completeness.** The old DFS was exhaustive within a seed's reachable space. A random walk without backtracking can miss chains that only deep backtracking would find. For ENABLE-sized dictionaries this is negligible in practice — most seeds have many reachable chains, and 1000 walks overwhelmingly find one.
- **Test suite impact.** `test_build_chain_backtracks_past_a_dead_end_branch` is renamed and re-framed: it now asserts that the retry loop gets past a dead-end letter rather than that a single call backtracks within itself. Other exact-chain tests continue to pass because the small fixture dictionaries have only one valid walk.
- **Performance.** A walk is O(max_length × 26) signature lookups. 1000 walks × small cost per walk is still sub-second against ENABLE in practice.
- **Supersedes ADR 0005 for the algorithm only.** Seed validation and the public `build_chain` contract (returns `list[str] | None`) are preserved.
