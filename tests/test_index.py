from shuffalo.index import build_index


def test_empty_word_list_produces_empty_index():
    assert build_index([]) == {}
