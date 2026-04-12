import random
import time
import uuid
from dataclasses import dataclass, field
from functools import lru_cache
from typing import Annotated

from fastapi import Body, Depends, FastAPI, HTTPException
from pydantic import BaseModel, Field

from shuffalo.create import build_chain
from shuffalo.dictionary import load_default_index
from shuffalo.play import solve


@lru_cache(maxsize=1)
def get_index() -> dict[str, list[str]]:
    return load_default_index()


IndexDep = Annotated[dict[str, list[str]], Depends(get_index)]


@dataclass
class GameState:
    game_id: str
    chain: list[str]
    round: int = 4
    hints_used: int = 0
    max_length: int = 9
    created_at: float = field(default_factory=time.monotonic)
    hinted_positions: set[int] = field(default_factory=set)

    @property
    def bag(self) -> str:
        return self.chain[self.round - len(self.chain[0])]


_games: dict[str, GameState] = {}
_TTL_SECONDS: float = 2 * 60 * 60  # 2 hours, per ADR 0017


def _expire_stale_games() -> None:
    now = time.monotonic()
    stale = [gid for gid, state in _games.items() if now - state.created_at > _TTL_SECONDS]
    for gid in stale:
        del _games[gid]


class CreateGameRequest(BaseModel):
    seed: str | None = Field(default=None)
    max_length: int = 9
    rng_seed: int | None = Field(default=None)


_SEED_ATTEMPTS = 50


def _four_letter_words(index: dict[str, list[str]]) -> list[str]:
    return [w for sig, ws in index.items() if len(sig) == 4 for w in ws]


def _new_chain(
    index: dict[str, list[str]],
    max_length: int,
    seed: str | None,
    rng_seed: int | None,
) -> list[str]:
    if seed is not None:
        chain = build_chain(seed=seed, index=index, max_length=max_length, rng_seed=rng_seed)
        if chain is None:
            raise HTTPException(status_code=422, detail=f"no chain found from seed {seed!r}")
        return chain
    rng = random.Random(rng_seed)
    candidates = _four_letter_words(index)
    if not candidates:
        raise HTTPException(status_code=503, detail="dictionary has no 4-letter seeds")
    for _ in range(_SEED_ATTEMPTS):
        picked = rng.choice(candidates)
        chain = build_chain(seed=picked, index=index, max_length=max_length, rng_seed=rng_seed)
        if chain is not None:
            return chain
    raise HTTPException(
        status_code=503,
        detail=f"could not build a full chain in {_SEED_ATTEMPTS} seed attempts",
    )


class CreateGameResponse(BaseModel):
    game_id: str
    bag: str
    round: int
    max_length: int


class GuessRequest(BaseModel):
    word: str


class GuessResponse(BaseModel):
    correct: bool
    bag: str | None
    round: int
    done: bool


class HintResponse(BaseModel):
    letter: str
    position: int


app = FastAPI(title="Shuffalo", version="0.0.0")


@app.get("/healthz")
def healthz() -> dict[str, str]:
    return {"status": "ok"}


@app.post("/games", status_code=201, response_model=CreateGameResponse)
def create_game(
    index: IndexDep,
    req: Annotated[CreateGameRequest, Body(default_factory=CreateGameRequest)],
) -> CreateGameResponse:
    try:
        chain = _new_chain(
            index=index,
            max_length=req.max_length,
            seed=req.seed,
            rng_seed=req.rng_seed,
        )
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    _expire_stale_games()
    game_id = str(uuid.uuid4())
    state = GameState(game_id=game_id, chain=chain, max_length=req.max_length)
    _games[game_id] = state
    return CreateGameResponse(
        game_id=game_id,
        bag=state.bag,
        round=state.round,
        max_length=state.max_length,
    )


@app.post("/games/{game_id}/guess", response_model=GuessResponse)
def guess(
    game_id: str,
    req: GuessRequest,
    index: IndexDep,
) -> GuessResponse:
    state = _games.get(game_id)
    if state is None:
        raise HTTPException(status_code=404, detail="game not found")
    answers = solve(bag=state.bag, target_length=state.round, index=index)
    if req.word.lower() in answers:
        state.round += 1
        state.hinted_positions = set()
        done = state.round > state.max_length
        next_bag = None if done else state.bag
        return GuessResponse(correct=True, bag=next_bag, round=state.round, done=done)
    return GuessResponse(correct=False, bag=state.bag, round=state.round, done=False)


@app.get("/games/{game_id}/hint", response_model=HintResponse)
def get_hint(game_id: str) -> HintResponse:
    state = _games.get(game_id)
    if state is None:
        raise HTTPException(status_code=404, detail="game not found")
    answer = state.chain[state.round - len(state.chain[0])]
    unhinted = [i for i in range(len(answer)) if i not in state.hinted_positions]
    if not unhinted:
        raise HTTPException(status_code=404, detail="all letters already hinted")
    position = random.choice(unhinted)
    state.hinted_positions.add(position)
    state.hints_used += 1
    return HintResponse(letter=answer[position], position=position)
