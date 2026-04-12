from shuffalo.index import build_index


def test_empty_word_list_produces_empty_index():
    assert build_index([]) == {}


def test_single_word_is_bucketed_under_its_signature():
    assert build_index(["cat"]) == {"act": ["cat"]}


def test_anagrams_share_the_same_bucket():
    idx = build_index(["silent", "listen"])
    assert sorted(idx["eilnst"]) == ["listen", "silent"]
