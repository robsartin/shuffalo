import uuid
from dataclasses import dataclass, field
from functools import lru_cache

from fastapi import Depends, FastAPI
from pydantic import BaseModel

from shuffalo.create import build_chain
from shuffalo.dictionary import load_default_index


@lru_cache(maxsize=1)
def get_index() -> dict[str, list[str]]:
    return load_default_index()


@dataclass
class GameState:
    game_id: str
    chain: list[str]
    round: int = 4
    hints_used: int = 0
    max_length: int = 9

    @property
    def bag(self) -> str:
        return self.chain[self.round - len(self.chain[0])]


_games: dict[str, GameState] = {}


class CreateGameRequest(BaseModel):
    seed: str
    max_length: int = 9
    rng_seed: int | None = None


class CreateGameResponse(BaseModel):
    game_id: str
    bag: str
    round: int
    max_length: int


app = FastAPI(title="Shuffalo", version="0.0.0")


@app.get("/healthz")
def healthz() -> dict[str, str]:
    return {"status": "ok"}


@app.post("/games", status_code=201, response_model=CreateGameResponse)
def create_game(
    req: CreateGameRequest,
    index: dict[str, list[str]] = Depends(get_index),
) -> CreateGameResponse:
    chain = build_chain(
        seed=req.seed,
        index=index,
        max_length=req.max_length,
        rng_seed=req.rng_seed,
    )
    if chain is None:
        from fastapi import HTTPException

        raise HTTPException(status_code=422, detail=f"no chain found from seed {req.seed!r}")
    game_id = str(uuid.uuid4())
    state = GameState(game_id=game_id, chain=chain, max_length=req.max_length)
    _games[game_id] = state
    return CreateGameResponse(
        game_id=game_id,
        bag=state.bag,
        round=state.round,
        max_length=state.max_length,
    )
