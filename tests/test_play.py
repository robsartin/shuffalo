from shuffalo.index import build_index
from shuffalo.play import solve


def test_solve_finds_an_exact_anagram():
    idx = build_index(["cat"])
    assert solve(bag="tca", target_length=3, index=idx) == ["cat"]
