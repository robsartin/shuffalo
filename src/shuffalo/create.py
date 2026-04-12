from shuffalo.signature import signature

_ALPHABET = "abcdefghijklmnopqrstuvwxyz"


def build_chain(
    *,
    seed: str,
    index: dict[str, list[str]],
    max_length: int = 9,
    attempts: int = 1000,  # noqa: ARG001  — used in follow-up cycle
    rng_seed: int | None = None,  # noqa: ARG001  — used in follow-up cycle
) -> list[str] | None:
    if len(seed) != 4:
        raise ValueError(f"seed must be 4 letters, got {seed!r} of length {len(seed)}")
    if not seed.isalpha():
        raise ValueError(f"seed must be alphabetic, got {seed!r}")
    if seed not in index.get(signature(seed), []):
        raise ValueError(f"seed {seed!r} is not in the dictionary")
    return _extend(chain=[seed], bag=seed, index=index, max_length=max_length)


def _extend(
    *, chain: list[str], bag: str, index: dict[str, list[str]], max_length: int
) -> list[str] | None:
    if len(bag) == max_length:
        return chain
    for letter in _ALPHABET:
        words = index.get(signature(bag + letter), [])
        if not words:
            continue
        result = _extend(
            chain=chain + [min(words)],
            bag=bag + letter,
            index=index,
            max_length=max_length,
        )
        if result is not None:
            return result
    return None
