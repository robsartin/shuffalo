def choose_mode() -> str:
    choice = input("> ").strip()
    if choice == "1":
        return "guesser"
    if choice == "2":
        return "creator"
    raise ValueError(f"invalid mode selection: {choice!r}")
