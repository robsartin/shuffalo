from collections import Counter

import pytest
from hypothesis import given
from hypothesis import strategies as st

from shuffalo.index import build_index
from shuffalo.play import solve

_LETTERS = "abcdefghijklmnopqrstuvwxyz"


def test_solve_finds_an_exact_anagram():
    idx = build_index(["cat"])
    assert solve(bag="tca", target_length=3, index=idx) == ["cat"]


def test_solve_finds_shorter_words_inside_a_larger_bag():
    idx = build_index(["cat", "act", "at"])
    assert solve(bag="cat", target_length=2, index=idx) == ["at"]


def test_solve_normalizes_uppercase_bag_to_lowercase():
    idx = build_index(["cat"])
    assert solve(bag="TCA", target_length=3, index=idx) == ["cat"]


def test_solve_rejects_non_alphabetic_bag():
    with pytest.raises(ValueError):
        solve(bag="ca1", target_length=3, index={})


@given(
    words=st.lists(
        st.text(alphabet=_LETTERS, min_size=1, max_size=6),
        min_size=0,
        max_size=20,
        unique=True,
    ),
    bag=st.text(alphabet=_LETTERS, min_size=1, max_size=8),
    target_length=st.integers(min_value=1, max_value=8),
)
def test_solve_results_obey_game_invariants(words, bag, target_length):
    idx = build_index(words)
    results = solve(bag=bag, target_length=target_length, index=idx)

    # No duplicates.
    assert len(results) == len(set(results))

    bag_counts = Counter(bag)
    for word in results:
        # Every result has the requested length.
        assert len(word) == target_length
        # Every result is in the source dictionary.
        assert word in words
        # Every result is a subset-anagram of the bag.
        for letter, count in Counter(word).items():
            assert count <= bag_counts[letter]
