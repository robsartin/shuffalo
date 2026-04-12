import pytest

from shuffalo.create import build_chain


def test_build_chain_rejects_seed_that_is_not_four_letters():
    with pytest.raises(ValueError):
        build_chain(seed="cat", index={})


def test_build_chain_rejects_seed_not_in_dictionary():
    with pytest.raises(ValueError):
        build_chain(seed="xxxx", index={})
