import pytest
from fastapi.testclient import TestClient

from shuffalo.api import app
from shuffalo.api.app import get_index
from shuffalo.index import build_index


@pytest.fixture
def tiny_index():
    idx = build_index(["arts", "start", "starts"])
    app.dependency_overrides[get_index] = lambda: idx
    yield idx
    app.dependency_overrides.clear()


def test_healthz_returns_ok():
    client = TestClient(app)
    response = client.get("/healthz")
    assert response.status_code == 200
    assert response.json() == {"status": "ok"}


def test_post_games_creates_a_game_with_the_given_seed(tiny_index):
    client = TestClient(app)
    response = client.post("/games", json={"seed": "arts", "max_length": 6, "rng_seed": 0})
    assert response.status_code == 201
    data = response.json()
    assert data["bag"] == "arts"
    assert data["round"] == 4
    assert data["max_length"] == 6
    assert isinstance(data["game_id"], str) and len(data["game_id"]) > 0


def test_post_games_with_no_body_picks_a_random_seed(tiny_index):
    client = TestClient(app)
    response = client.post("/games", json={"max_length": 6})
    assert response.status_code == 201
    data = response.json()
    # The tiny fixture only has "arts" as a 4-letter seed, so that's what's picked.
    assert data["bag"] == "arts"
    assert data["round"] == 4


def test_post_games_returns_422_for_an_invalid_seed(tiny_index):
    client = TestClient(app)
    response = client.post("/games", json={"seed": "xyza", "max_length": 6})
    assert response.status_code == 422


def test_post_guess_correct_word_advances_the_round(tiny_index):
    client = TestClient(app)
    game_id = client.post("/games", json={"seed": "arts", "max_length": 6, "rng_seed": 0}).json()[
        "game_id"
    ]

    response = client.post(f"/games/{game_id}/guess", json={"word": "arts"})
    assert response.status_code == 200
    data = response.json()
    assert data["correct"] is True
    assert data["round"] == 5
    assert data["bag"] == "start"
    assert data["done"] is False


def test_post_guess_wrong_word_keeps_the_round(tiny_index):
    client = TestClient(app)
    game_id = client.post("/games", json={"seed": "arts", "max_length": 6, "rng_seed": 0}).json()[
        "game_id"
    ]

    response = client.post(f"/games/{game_id}/guess", json={"word": "nope"})
    assert response.status_code == 200
    data = response.json()
    assert data["correct"] is False
    assert data["round"] == 4
    assert data["bag"] == "arts"
    assert data["done"] is False


def test_post_guess_returns_404_when_game_does_not_exist(tiny_index):
    client = TestClient(app)
    response = client.post("/games/does-not-exist/guess", json={"word": "arts"})
    assert response.status_code == 404


def test_get_hint_returns_an_unhinted_letter_with_position(tiny_index):
    client = TestClient(app)
    game_id = client.post("/games", json={"seed": "arts", "max_length": 6, "rng_seed": 0}).json()[
        "game_id"
    ]

    response = client.get(f"/games/{game_id}/hint")
    assert response.status_code == 200
    data = response.json()
    # Round 4 answer is "arts"; the hint reveals some random letter at its
    # correct position.
    assert 0 <= data["position"] < 4
    assert "arts"[data["position"]] == data["letter"]


def test_get_hint_eventually_returns_404_when_all_letters_are_hinted(tiny_index):
    client = TestClient(app)
    game_id = client.post("/games", json={"seed": "arts", "max_length": 6, "rng_seed": 0}).json()[
        "game_id"
    ]

    positions: set[int] = set()
    for _ in range(4):
        response = client.get(f"/games/{game_id}/hint")
        assert response.status_code == 200
        positions.add(response.json()["position"])
    assert positions == {0, 1, 2, 3}

    exhausted = client.get(f"/games/{game_id}/hint")
    assert exhausted.status_code == 404


def test_games_older_than_the_ttl_are_evicted(tiny_index):
    import sys

    app_module = sys.modules["shuffalo.api.app"]

    client = TestClient(app)
    stale_id = client.post("/games", json={"seed": "arts", "max_length": 6, "rng_seed": 0}).json()[
        "game_id"
    ]
    assert stale_id in app_module._games

    # Age the game past the TTL by rewinding its created_at.
    app_module._games[stale_id].created_at -= app_module._TTL_SECONDS + 1

    # Any subsequent request runs the janitor.
    client.post("/games", json={"seed": "arts", "max_length": 6, "rng_seed": 0})
    assert stale_id not in app_module._games
