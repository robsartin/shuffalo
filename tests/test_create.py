import pytest

from shuffalo.index import build_index
from shuffalo.create import build_chain


def test_build_chain_rejects_seed_that_is_not_four_letters():
    with pytest.raises(ValueError):
        build_chain(seed="cat", index={})


def test_build_chain_rejects_seed_not_in_dictionary():
    with pytest.raises(ValueError):
        build_chain(seed="xxxx", index={})


def test_build_chain_returns_just_the_seed_when_max_length_equals_seed_length():
    idx = build_index(["arts"])
    assert build_chain(seed="arts", index=idx, max_length=4) == ["arts"]


def test_build_chain_extends_seed_by_one_letter_when_a_word_exists():
    idx = build_index(["arts", "start"])
    assert build_chain(seed="arts", index=idx, max_length=5) == ["arts", "start"]


def test_build_chain_returns_none_when_no_extension_exists():
    idx = build_index(["arts"])
    assert build_chain(seed="arts", index=idx, max_length=5) is None


def test_build_chain_backtracks_past_a_dead_end_branch():
    # 'b' yields a 5-letter word with no 6-letter extension;
    # 't' yields a 5-letter word that does extend to 6.
    # Greedy-first-letter would stop at 'b' and return None.
    idx = build_index(
        [
            "arts",    # seed
            "barst",   # dead-end extension via 'b'
            "start",   # productive extension via 't'
            "starts",  # 6-letter extension of 'start' via 's'
        ]
    )
    assert build_chain(seed="arts", index=idx, max_length=6) == ["arts", "start", "starts"]
