from itertools import combinations

from shuffalo.signature import signature


def solve(*, bag: str, target_length: int, index: dict[str, list[str]]) -> list[str]:
    bag = bag.lower()
    if not bag.isalpha():
        raise ValueError(f"bag must be alphabetic, got {bag!r}")
    if target_length > len(bag):
        return []
    answers: set[str] = set()
    for combo in combinations(bag, target_length):
        answers.update(index.get(signature("".join(combo)), []))
    return sorted(answers)


def hint(
    *,
    bag: str,
    target_length: int,
    index: dict[str, list[str]],
    reveal_index: int,
) -> str:
    answers = solve(bag=bag, target_length=target_length, index=index)
    return answers[0][reveal_index]
