import pytest

from shuffalo import cli as cli_module
from shuffalo.cli import choose_mode, main, run_creator, run_guesser
from shuffalo.index import build_index


def test_choose_mode_returns_guesser_when_user_types_1(monkeypatch):
    monkeypatch.setattr("builtins.input", lambda *_: "1")
    assert choose_mode() == "guesser"


def test_choose_mode_prints_menu_before_reading_input(capsys, monkeypatch):
    monkeypatch.setattr("builtins.input", lambda *_: "1")
    choose_mode()
    out = capsys.readouterr().out
    assert "guesser" in out.lower()
    assert "creator" in out.lower()


def test_choose_mode_returns_creator_when_user_types_2(monkeypatch):
    monkeypatch.setattr("builtins.input", lambda *_: "2")
    assert choose_mode() == "creator"


def test_choose_mode_reprompts_on_invalid_input(monkeypatch):
    responses = iter(["x", "", "1"])
    monkeypatch.setattr("builtins.input", lambda *_: next(responses))
    assert choose_mode() == "guesser"


def test_run_creator_prints_each_word_of_the_chain_on_its_own_line(capsys):
    idx = build_index(["arts", "start", "starts"])
    run_creator(seed="arts", index=idx, max_length=6)
    out = capsys.readouterr().out
    assert out.splitlines() == ["arts", "start", "starts"]


def test_run_creator_reports_when_no_chain_exists(capsys):
    idx = build_index(["arts"])
    run_creator(seed="arts", index=idx, max_length=5)
    out = capsys.readouterr().out
    assert "no chain" in out.lower()


def test_run_guesser_plays_a_single_round(capsys, monkeypatch):
    idx = build_index(["arts"])
    monkeypatch.setattr("builtins.input", lambda *_: "arts")
    run_guesser(index=idx, max_length=4)
    out = capsys.readouterr().out
    assert "arts" in out


def test_run_guesser_reprompts_on_multi_character_next_letter(capsys, monkeypatch):
    idx = build_index(["arts", "aster"])
    responses = iter(["arts", "ab", "e"])
    monkeypatch.setattr("builtins.input", lambda *_: next(responses))
    run_guesser(index=idx, max_length=5)
    out = capsys.readouterr().out
    assert "aster" in out


def test_run_guesser_reprompts_on_non_alphabetic_next_letter(capsys, monkeypatch):
    idx = build_index(["arts", "aster"])
    responses = iter(["arts", "1", "e"])
    monkeypatch.setattr("builtins.input", lambda *_: next(responses))
    run_guesser(index=idx, max_length=5)
    out = capsys.readouterr().out
    assert "aster" in out


def test_run_guesser_shows_the_current_bag_at_each_round(capsys, monkeypatch):
    idx = build_index(["arts", "aster"])
    responses = iter(["arts", "e"])
    monkeypatch.setattr("builtins.input", lambda *_: next(responses))
    run_guesser(index=idx, max_length=5)
    out = capsys.readouterr().out
    assert "bag: arts" in out
    assert "bag: artse" in out


def test_main_routes_to_run_guesser_when_mode_is_guesser(monkeypatch):
    import sys

    calls = []
    monkeypatch.setattr(sys, "argv", ["shuffalo"])
    monkeypatch.setattr("builtins.input", lambda *_: "1")
    monkeypatch.setattr(cli_module, "load_default_index", lambda: {})
    monkeypatch.setattr(cli_module, "run_guesser", lambda **kw: calls.append("guesser"))
    main()
    assert calls == ["guesser"]


def test_main_routes_to_run_creator_when_mode_is_creator(monkeypatch):
    import sys

    seeds = []
    responses = iter(["2", "arts"])
    monkeypatch.setattr(sys, "argv", ["shuffalo"])
    monkeypatch.setattr("builtins.input", lambda *_: next(responses))
    monkeypatch.setattr(cli_module, "load_default_index", lambda: {})
    monkeypatch.setattr(cli_module, "run_creator", lambda **kw: seeds.append(kw.get("seed")))
    main()
    assert seeds == ["arts"]


def test_shuffalo_console_script_entry_point_is_registered():
    import importlib.metadata as md

    scripts = md.entry_points(group="console_scripts")
    assert any(ep.name == "shuffalo" and ep.value == "shuffalo.cli:main" for ep in scripts)


def test_shuffalo_is_runnable_as_a_module():
    import shuffalo.__main__  # noqa: F401  # must import without side effects


def test_main_exits_cleanly_on_help_flag(capsys, monkeypatch):
    import sys

    monkeypatch.setattr(sys, "argv", ["shuffalo", "--help"])
    with pytest.raises(SystemExit) as excinfo:
        main()
    assert excinfo.value.code == 0
    assert "shuffalo" in capsys.readouterr().out.lower()
