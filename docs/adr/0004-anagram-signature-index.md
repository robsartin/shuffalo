---
Status: Accepted
Date: 2026-04-12
---

# ADR 0004: Index words by sorted-letter signature

## Context
Both modes need to answer "given this bag of letters, what dictionary words can I form?" efficiently. A full scan of 370k words per query works but wastes cycles. The classic idiom is to precompute a map from each word's *signature* (its letters sorted, as a string) to the list of words sharing that signature.

`"silent"` and `"listen"` both have signature `"eilnst"`. "Is this bag an anagram of a dictionary word?" reduces to an O(1) lookup.

## Decision
On engine init, build two indices from the word list:

- `signature -> list[str]` — words grouped by sorted-letter signature.
- `length -> list[str]` — words grouped by length (used by Create mode's growth search).

Both are plain `dict[str, list[str]]` held in memory.

## Consequences
- Init cost: one linear pass, negligible for 370k words.
- Memory: a few MB, fine.
- Query cost: O(1) for exact-signature hits; subset enumeration (Play mode) iterates combinations of the input bag, not the whole dictionary.
- Non-alphabetic / uppercase input is normalized at the API boundary; the indices hold lowercase `a`–`z` only.
