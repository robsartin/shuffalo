from pathlib import Path

from shuffalo.dictionary import load_default_index, load_index


def test_load_index_from_file(tmp_path: Path):
    word_file = tmp_path / "words.txt"
    word_file.write_text("cat\ndog\ntac\n")

    idx = load_index(word_file)

    assert sorted(idx["act"]) == ["cat", "tac"]
    assert idx["dgo"] == ["dog"]


def test_load_default_index_returns_the_packaged_dictionary():
    idx = load_default_index()
    assert "silent" in idx["eilnst"]


def test_default_index_excludes_archaic_words_not_in_curated_list():
    idx = load_default_index()
    # Present in the old words_alpha.txt, absent from ENABLE — we want them gone.
    assert "astr" not in idx.get("arst", [])
    assert "sart" not in idx.get("arst", [])
    assert "bactris" not in idx.get("abcirst", [])
