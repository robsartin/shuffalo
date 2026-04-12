from shuffalo.index import build_index
from shuffalo.play import hint


def test_hint_returns_the_letter_at_the_requested_index_of_a_valid_answer():
    idx = build_index(["cat"])
    assert hint(bag="tca", target_length=3, index=idx, reveal_index=0) == "c"
