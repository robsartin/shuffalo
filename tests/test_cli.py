from shuffalo.cli import choose_mode


def test_choose_mode_returns_guesser_when_user_types_1(monkeypatch):
    monkeypatch.setattr("builtins.input", lambda *_: "1")
    assert choose_mode() == "guesser"


def test_choose_mode_returns_creator_when_user_types_2(monkeypatch):
    monkeypatch.setattr("builtins.input", lambda *_: "2")
    assert choose_mode() == "creator"


def test_choose_mode_reprompts_on_invalid_input(monkeypatch):
    responses = iter(["x", "", "1"])
    monkeypatch.setattr("builtins.input", lambda *_: next(responses))
    assert choose_mode() == "guesser"
