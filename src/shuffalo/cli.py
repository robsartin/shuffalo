from shuffalo.create import build_chain


def choose_mode() -> str:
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
