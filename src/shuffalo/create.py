import random

from shuffalo.signature import signature

_ALPHABET = "abcdefghijklmnopqrstuvwxyz"


def build_chain(
    *,
    seed: str,
    index: dict[str, list[str]],
    max_length: int = 9,
    attempts: int = 1000,
    rng_seed: int | None = None,
) -> list[str] | None:
    if len(seed) != 4:
        raise ValueError(f"seed must be 4 letters, got {seed!r} of length {len(seed)}")
    if not seed.isalpha():
        raise ValueError(f"seed must be alphabetic, got {seed!r}")
    if seed not in index.get(signature(seed), []):
        raise ValueError(f"seed {seed!r} is not in the dictionary")

    rng = random.Random(rng_seed)
    for _ in range(attempts):
        chain = _random_walk(seed=seed, index=index, max_length=max_length, rng=rng)
        if chain is not None:
            return chain
    return None


def _random_walk(
    *,
    seed: str,
    index: dict[str, list[str]],
    max_length: int,
    rng: random.Random,
) -> list[str] | None:
    bag = seed
    chain = [seed]
    while len(bag) < max_length:
        valid = [
            (letter, words)
            for letter in _ALPHABET
            if (words := index.get(signature(bag + letter), []))
        ]
        if not valid:
            return None
        letter, words = rng.choice(valid)
        chain.append(rng.choice(words))
        bag += letter
    return chain
