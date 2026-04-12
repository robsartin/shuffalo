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
