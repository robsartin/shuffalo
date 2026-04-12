---
Status: Accepted
Supersedes: ADR 0003 (word-list source only; ADR 0012's in-package location still applies)
Date: 2026-04-12
---

# ADR 0013: Use the ENABLE word list as the curated dictionary

## Context
[ADR 0003](0003-word-list-source.md) vendored `words_alpha.txt` — a permissive ~370k-word English list — as the dictionary. The engine is correct against it, but for a playable game the list is too noisy:

- Solver results include archaic / jargon entries players don't recognize (`astr`, `sart`, `stra`, `teras`, …).
- Create-mode chains end with obscure words (real example: `arts → abstr → bracts → bactris → tribasic → biasteric`).

Issue [#6](https://github.com/robsartin/shuffalo/issues/6) proposed several paths to fix this. The user chose **Option A**: switch to a single well-curated word-game list.

[ENABLE](https://github.com/dolph/dictionary/blob/master/enable1.txt) (Enhanced North American Benchmark LExicon) is the de-facto word-game dictionary: ~172k words, public domain, used as the base of several Scrabble dictionaries. Spot-checked: common words like `silent`, `listen`, `arts`, `tsar`, `tears`, `stare` are present; archaic ones like `astr`, `sart`, `bactris`, `biasteric`, `stra` are absent.

## Decision
- Replace the vendored `words_alpha.txt` with **`enable1.txt`** (172,823 words, ~1.6 MB) as the default dictionary.
- Location remains `src/shuffalo/data/`, per ADR 0012.
- `shuffalo.dictionary.load_default_index()` loads the new file. `load_index(path)` continues to accept any custom word list.
- Remove the now-unused `words_alpha.txt` from the package.

## Consequences
- CLI output quality improves immediately: Create-mode chains are human-recognizable, Play-mode guesses stop including archaic anagrams.
- Some 4-letter seeds that previously produced a chain via obscure words will now return `None`. Acceptable — those chains weren't really playable anyway. If too many seeds become unreachable, we'll revisit with Option C (layered dictionary).
- Existing tests that reference specific archaic chain outputs must be updated; small curated test dictionaries continue to work unchanged.
- ENABLE is public-domain; no attribution requirement, but we'll note the source in the README.
- Supersedes ADR 0003 *only* for the choice of source list. The "vendor rather than download at runtime" decision from ADR 0003 stands; ADR 0012's in-package location also stands.
