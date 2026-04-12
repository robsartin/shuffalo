import pytest

from shuffalo.index import build_index
from shuffalo.play import solve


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
