from itertools import combinations

from shuffalo.signature import signature


def solve(*, bag: str, target_length: int, index: dict[str, list[str]]) -> list[str]:
    bag = bag.lower()
    if target_length > len(bag):
        return []
    answers: set[str] = set()
    for combo in combinations(bag, target_length):
        answers.update(index.get(signature("".join(combo)), []))
    return sorted(answers)
