from shuffalo.signature import signature

_ALPHABET = "abcdefghijklmnopqrstuvwxyz"


def build_chain(
    *, seed: str, index: dict[str, list[str]], max_length: int = 9
) -> list[str] | None:
    if len(seed) != 4:
        raise ValueError(f"seed must be 4 letters, got {seed!r} of length {len(seed)}")
    if seed not in index.get(signature(seed), []):
        raise ValueError(f"seed {seed!r} is not in the dictionary")

    chain = [seed]
    bag = seed
    while len(bag) < max_length:
        for letter in _ALPHABET:
            words = index.get(signature(bag + letter), [])
            if words:
                next_word = min(words)
                chain.append(next_word)
                bag = bag + letter
                break
        else:
            return None
    return chain
