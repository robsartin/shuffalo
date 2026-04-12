from shuffalo.signature import signature


def build_index(words):
    idx: dict[str, list[str]] = {}
    for word in words:
        idx.setdefault(signature(word), []).append(word)
    return idx
