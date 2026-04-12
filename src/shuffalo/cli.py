import argparse

from shuffalo.create import build_chain
from shuffalo.dictionary import load_default_index
from shuffalo.play import solve


def choose_mode() -> str:
    print("Mode?")
    print("  [1] guesser — I'll suggest a word each round")
    print("  [2] creator — I'll build a whole chain from a seed")
    while True:
        choice = input("> ").strip()
        if choice == "1":
            return "guesser"
        if choice == "2":
            return "creator"


def run_creator(*, seed: str, index: dict[str, list[str]], max_length: int = 9) -> None:
    chain = build_chain(seed=seed, index=index, max_length=max_length)
    if chain is None:
        print(f"no chain found from seed {seed!r}")
        return
    for word in chain:
        print(word)


def run_guesser(*, index: dict[str, list[str]], max_length: int = 9) -> None:
    bag = input("4-letter bag: ").strip().lower()
    for target in range(4, max_length + 1):
        answers = solve(bag=bag, target_length=target, index=index)
        guess = answers[0] if answers else "(no valid word)"
        print(f"round {target} (bag: {bag}): {guess}")
        if target < max_length:
            bag += _prompt_for_next_letter()


def _prompt_for_next_letter() -> str:
    while True:
        entry = input("next letter added: ").strip().lower()
        if len(entry) == 1 and entry.isalpha():
            return entry
        print("  (please enter exactly one letter)")


def main() -> None:
    parser = argparse.ArgumentParser(
        prog="shuffalo",
        description="Play one game of Shuffalo (guesser or creator mode).",
    )
    parser.parse_args()
    index = load_default_index()
    mode = choose_mode()
    if mode == "guesser":
        run_guesser(index=index)
    else:
        seed = input("4-letter seed: ").strip().lower()
        run_creator(seed=seed, index=index)
