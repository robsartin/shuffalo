import pytest

from shuffalo.index import build_index
from shuffalo.play import NoAnswerAvailableError, hint


def test_hint_returns_the_letter_at_the_requested_index_of_a_valid_answer():
    idx = build_index(["cat"])
    assert hint(bag="tca", target_length=3, index=idx, reveal_index=0) == "c"


def test_hint_raises_when_no_answer_exists():
    with pytest.raises(NoAnswerAvailableError):
        hint(bag="xyz", target_length=3, index={}, reveal_index=0)
