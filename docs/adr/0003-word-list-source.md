---
Status: Accepted
Date: 2026-04-12
---

# ADR 0003: Vendor `words_alpha.txt` as the word source

## Context
Both Create mode and Play mode need a dictionary of valid English words (~370k entries). The canonical public-domain source is `words_alpha.txt` from the `dwyl/english-words` repository, which the user has locally.

## Decision
Vendor `words_alpha.txt` at `data/words_alpha.txt` and commit it to the repo (~4 MB). Load lazily at engine-init time. **Do not** use Git LFS at this size.

## Consequences
- No network dependency at runtime.
- Word list is stable across checkouts; reproducibility is trivial.
- If we later want a different source (Scrabble dictionary, themed list, localized lists), it becomes a new ADR superseding this one.
- Engine APIs take a `word_list_path` parameter so tests can supply tiny fixture dictionaries rather than loading all 370k entries.
