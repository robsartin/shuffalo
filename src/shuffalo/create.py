def build_chain(*, seed: str, index: dict[str, list[str]], max_length: int = 9) -> list[str] | None:
    if len(seed) != 4:
        raise ValueError(f"seed must be 4 letters, got {seed!r} of length {len(seed)}")
