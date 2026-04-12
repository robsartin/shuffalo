def choose_mode() -> str:
    choice = input("> ").strip()
    if choice == "1":
        return "guesser"
    raise ValueError(f"invalid mode selection: {choice!r}")
