from pathlib import Path

from shuffalo.index import build_index


def load_index(path: Path) -> dict[str, list[str]]:
    words = path.read_text().split()
    return build_index(words)
