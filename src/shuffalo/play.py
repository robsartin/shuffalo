from shuffalo.signature import signature


def solve(*, bag: str, target_length: int, index: dict[str, list[str]]) -> list[str]:
    return sorted(index.get(signature(bag), []))
