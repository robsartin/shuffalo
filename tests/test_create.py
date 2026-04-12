from collections import Counter

import pytest
from hypothesis import assume, given
from hypothesis import strategies as st

from shuffalo.create import build_chain
from shuffalo.index import build_index
from shuffalo.signature import signature


def test_build_chain_rejects_seed_that_is_not_four_letters():
    with pytest.raises(ValueError):
        build_chain(seed="cat", index={})


def test_build_chain_rejects_seed_not_in_dictionary():
    with pytest.raises(ValueError):
        build_chain(seed="xxxx", index={})


def test_build_chain_rejects_non_alphabetic_seed_with_clear_message():
    with pytest.raises(ValueError, match="alphabetic"):
        build_chain(seed="ca1y", index={})


def test_build_chain_returns_just_the_seed_when_max_length_equals_seed_length():
    idx = build_index(["arts"])
    assert build_chain(seed="arts", index=idx, max_length=4) == ["arts"]


def test_build_chain_accepts_attempts_and_rng_seed_parameters():
    idx = build_index(["arts"])
    assert build_chain(seed="arts", index=idx, max_length=4, attempts=10, rng_seed=42) == ["arts"]


def test_build_chain_produces_different_chains_with_different_rng_seeds():
    # Two independent valid extensions from "arts": 'b'→"brats" and 't'→"start".
    idx = build_index(["arts", "brats", "start"])
    seen: set[tuple[str, ...]] = set()
    for rs in range(20):
        chain = build_chain(seed="arts", index=idx, max_length=5, attempts=1, rng_seed=rs)
        if chain is not None:
            seen.add(tuple(chain))
    assert len(seen) > 1, f"expected multiple distinct chains, got {seen}"


def test_build_chain_extends_seed_by_one_letter_when_a_word_exists():
    idx = build_index(["arts", "start"])
    assert build_chain(seed="arts", index=idx, max_length=5) == ["arts", "start"]


def test_build_chain_returns_none_when_no_extension_exists():
    idx = build_index(["arts"])
    assert build_chain(seed="arts", index=idx, max_length=5) is None


def test_build_chain_retries_past_a_dead_end_walk():
    # 'b' yields a 5-letter word with no 6-letter extension;
    # 't' yields a 5-letter word that does extend to 6. A single random
    # walk that picks 'b' first dead-ends. The retry loop (default 1000
    # attempts) has overwhelming probability of eventually picking 't'.
    idx = build_index(
        [
            "arts",  # seed
            "barst",  # dead-end extension via 'b'
            "start",  # productive extension via 't'
            "starts",  # 6-letter extension of 'start' via 's'
        ]
    )
    chain = build_chain(seed="arts", index=idx, max_length=6, rng_seed=0)
    assert chain == ["arts", "start", "starts"]


@given(
    words=st.sets(
        st.text(alphabet="abcde", min_size=4, max_size=6),
        min_size=1,
        max_size=12,
    ),
)
def test_build_chain_result_satisfies_game_invariants(words):
    seeds = sorted(w for w in words if len(w) == 4)
    assume(seeds)
    seed = seeds[0]
    idx = build_index(list(words))

    chain = build_chain(seed=seed, index=idx, max_length=6)
    if chain is None:
        return

    assert chain[0] == seed
    assert len(chain) == 6 - len(seed) + 1

    for i, word in enumerate(chain):
        assert len(word) == len(seed) + i
        assert word in idx.get(signature(word), [])
        if i > 0:
            diff = Counter(word) - Counter(chain[i - 1])
            assert sum(diff.values()) == 1
