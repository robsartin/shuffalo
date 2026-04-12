# Shuffalo

A word-chain puzzle game engine inspired by The New Yorker's [Shuffalo](https://www.newyorker.com/puzzles-and-games-dept/shuffalo).

## The game

Starting from a 4-letter word, each round adds one new letter to the bag and asks you to form a word using **every** letter in the bag:

| Round | Bag size | Word length |
|------:|---------:|------------:|
| 1     | 4        | 4           |
| 2     | 5        | 5           |
| 3     | 6        | 6           |
| 4     | 7        | 7           |
| 5     | 8        | 8           |
| Bonus | 9        | 9           |

Each letter is used at most once per word. Letters may appear in any position.

## Modes

- **Create mode** constructs a legal chain: pick a 4-letter seed, then find a growth letter at each step such that a valid dictionary word exists at the next length. This is a search problem ([ADR 0005](docs/adr/0005-create-mode-dfs.md)).
- **Play mode** solves rounds: given the current letter bag and target length, return valid dictionary words (or a hint letter). This is a lookup problem ([ADR 0006](docs/adr/0006-play-mode-solver.md)).

## Architecture

```mermaid
graph TD
  WL[src/shuffalo/data/words_alpha.txt]
  IX[Signature and length indices]
  CR[Create mode<br/>DFS chain builder]
  PL[Play mode<br/>subset-signature solver]
  CLI[CLI / future UI]

  WL --> IX
  IX --> CR
  IX --> PL
  CLI --> CR
  CLI --> PL
```

### Create-mode flow

```mermaid
flowchart TD
  S[Pick 4-letter seed] --> B[bag = letters of seed]
  B --> N{bag size &lt; 9?}
  N -- no --> OK[Emit chain]
  N -- yes --> L[Try growth letter L]
  L --> Q{bag + L has a valid<br/>word of len bag+1?}
  Q -- yes --> E[Extend chain, bag := bag+L] --> B
  Q -- no --> L
```

### Play-mode flow

```mermaid
flowchart LR
  I[bag + target length] --> C[Enumerate combinations<br/>of bag at target length]
  C --> G[Compute signature of each]
  G --> X[Lookup in signature index]
  X --> W[Return dictionary words]
```

## Repository layout

See [ADR 0007](docs/adr/0007-project-layout.md).

- `src/shuffalo/` — engine package.
- `tests/` — pytest suite.
- `src/shuffalo/data/words_alpha.txt` — vendored dictionary ([ADR 0003](docs/adr/0003-word-list-source.md), location per [ADR 0012](docs/adr/0012-package-data-location.md)).
- `docs/adr/` — architecture decision records.

## Run it

After `pip install -e .` (see Development below), play one game:

```bash
shuffalo        # or: python -m shuffalo
```

You'll be asked to pick a mode:

```
Mode?
  [1] guesser — I'll suggest a word each round
  [2] creator — I'll build a whole chain from a seed
> 2
4-letter seed: arts
arts
brats
rabats
bastard
bastardy
bastardly
```

In **guesser** mode, type the 4-letter bag the puzzle gave you; after each round, type the new letter the puzzle added. The tool prints its guess for rounds 4 through 9.

In **creator** mode, type a 4-letter seed; the tool prints a full 4→9 chain. Creator mode runs up to 1000 randomized walks per seed ([ADR 0014](docs/adr/0014-create-mode-randomized-retries.md)), so the same seed will produce **different chains on different runs** — run it twice for variety.

The dictionary is the [ENABLE word list](https://github.com/dolph/dictionary/blob/master/enable1.txt) — ~172k curated English words used by several Scrabble dictionaries ([ADR 0013](docs/adr/0013-word-list-enable.md)).

## Play in the browser

Two processes — a FastAPI backend and a Vite dev server. Requires Python 3.12 and Node.js.

```bash
# Terminal 1: backend
python3.12 -m venv .venv
source .venv/bin/activate
pip install -e '.[dev]'
uvicorn shuffalo.api:app --reload --port 8000

# Terminal 2: frontend
cd web
npm install
npm run dev              # opens http://localhost:5173
```

The Vite dev server proxies `/api/*` to the backend on port 8000 (see `web/vite.config.ts`).

Architecture is a FastAPI JSON API + React SPA ([ADR 0015](docs/adr/0015-web-ui-architecture.md), [ADR 0016](docs/adr/0016-frontend-stack.md)). Game state is in-memory per-process ([ADR 0017](docs/adr/0017-web-ui-state-storage.md)).

## Development

Requires Python 3.12.

```bash
python3.12 -m venv .venv
source .venv/bin/activate
pip install -e '.[dev]'
pytest
```

The frontend has its own test suite under `web/`:

```bash
cd web
npm ci
npm test             # watch mode
npm run test:coverage   # one-shot run with coverage gate (80%, ADR 0018)
```

### How we work

- **Pure TDD.** Every line of implementation is driven by one failing test. Commits read as `test: …` (red→green) or `refactor: …`. Failed attempts are abandoned rather than salvaged.
- **ADR-first.** Non-trivial decisions land in `docs/adr/` as numbered MADR files *before* the enacting code.
- **`main` is protected.** Every change lands via reviewed PR ([ADR 0008](docs/adr/0008-branch-protection.md)).
- **80% coverage floor.** CI fails any PR that drops line coverage below 80% — backend ([ADR 0009](docs/adr/0009-coverage-floor.md)) and frontend ([ADR 0018](docs/adr/0018-frontend-coverage-floor.md)).

## License

TBD.
