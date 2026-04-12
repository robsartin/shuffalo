from importlib.resources import files
from pathlib import Path

from shuffalo.index import build_index


def load_index(path: Path) -> dict[str, list[str]]:
    return build_index(path.read_text().split())


def load_default_index() -> dict[str, list[str]]:
    resource = files("shuffalo") / "data" / "words_alpha.txt"
    return build_index(resource.read_text(encoding="utf-8").split())
