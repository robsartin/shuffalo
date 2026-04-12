def choose_mode() -> str:
    while True:
        choice = input("> ").strip()
        if choice == "1":
            return "guesser"
        if choice == "2":
            return "creator"
