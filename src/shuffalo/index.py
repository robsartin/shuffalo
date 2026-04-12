from shuffalo.signature import signature


def build_index(words):
    idx = {}
    for word in words:
        idx[signature(word)] = [word]
    return idx
