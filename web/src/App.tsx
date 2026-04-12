import { useCallback, useEffect, useState } from "react";

type GameState = {
  game_id: string;
  bag: string;
  round: number;
  max_length: number;
};

type GuessResult = {
  correct: boolean;
  bag: string | null;
  round: number;
  done: boolean;
};

type Game = GameState & { done: boolean };

async function createGame(seed: string): Promise<GameState> {
  const response = await fetch("/api/games", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ seed }),
  });
  if (!response.ok) {
    throw new Error(`create game failed: ${response.status}`);
  }
  return response.json();
}

async function submitGuess(gameId: string, word: string): Promise<GuessResult> {
  const response = await fetch(`/api/games/${gameId}/guess`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ word }),
  });
  return response.json();
}

async function fetchHint(gameId: string, revealIndex: number): Promise<string | null> {
  const response = await fetch(`/api/games/${gameId}/hint?reveal_index=${revealIndex}`);
  if (!response.ok) return null;
  const data: { letter: string } = await response.json();
  return data.letter;
}

export function App() {
  const [seed, setSeed] = useState("");
  const [game, setGame] = useState<Game | null>(null);
  const [selected, setSelected] = useState<string[]>([]);
  const [lastGuess, setLastGuess] = useState<
    { word: string; correct: boolean } | null
  >(null);
  const [hint, setHint] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const start = useCallback(async () => {
    setError(null);
    try {
      const state = await createGame(seed.trim().toLowerCase());
      setGame({ ...state, done: false });
      setSelected([]);
      setLastGuess(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  }, [seed]);

  const toggleLetter = useCallback(
    (index: number) => {
      if (!game || game.done) return;
      setSelected((prev) => {
        const idx = prev.indexOf(String(index));
        if (idx >= 0) {
          return prev.filter((_, i) => i !== idx);
        }
        return [...prev, String(index)];
      });
    },
    [game],
  );

  const submit = useCallback(async () => {
    if (!game) return;
    const word = selected
      .map((i) => game.bag[parseInt(i, 10)])
      .join("")
      .toLowerCase();
    const result = await submitGuess(game.game_id, word);
    setLastGuess({ word, correct: result.correct });
    if (result.correct) {
      setGame({
        ...game,
        round: result.round,
        bag: result.bag ?? game.bag,
        done: result.done,
      });
      setSelected([]);
    }
  }, [game, selected]);

  const requestHint = useCallback(async () => {
    if (!game) return;
    const letter = await fetchHint(game.game_id, 0);
    if (letter) setHint(letter);
  }, [game]);

  useEffect(() => {
    // Clear guess + hint feedback on new bag.
    if (game) {
      setLastGuess(null);
      setHint(null);
    }
  }, [game?.bag]);

  if (!game) {
    return (
      <main className="start">
        <h1>Shuffalo</h1>
        <p>Enter a 4-letter seed to begin.</p>
        <input
          value={seed}
          onChange={(e) => setSeed(e.target.value)}
          maxLength={4}
          placeholder="arts"
        />
        <button onClick={start} disabled={seed.trim().length !== 4}>
          Start
        </button>
        {error && <p className="error">{error}</p>}
      </main>
    );
  }

  const bagLetters = game.bag.split("");
  return (
    <main className="game">
      <h1>Shuffalo</h1>
      <p className="round">
        Round {game.round} — guess a {game.round}-letter word
      </p>
      <ul className="wheel">
        {bagLetters.map((letter, i) => {
          const on = selected.includes(String(i));
          return (
            <li key={i}>
              <button
                onClick={() => toggleLetter(i)}
                className={on ? "on" : "off"}
                disabled={game.done}
              >
                {letter.toUpperCase()}
              </button>
            </li>
          );
        })}
      </ul>
      <p className="guess">
        Your guess:{" "}
        <strong>
          {selected.map((i) => game.bag[parseInt(i, 10)].toUpperCase()).join("") ||
            "(tap letters)"}
        </strong>
      </p>
      <div className="actions">
        <button onClick={() => setSelected([])} disabled={selected.length === 0}>
          Clear
        </button>
        <button onClick={requestHint} disabled={game.done}>
          Hint
        </button>
        <button
          onClick={submit}
          disabled={selected.length !== game.round || game.done}
        >
          Submit
        </button>
      </div>
      {hint && <p className="hint">Hint: {hint.toUpperCase()}</p>}
      {lastGuess && (
        <p className={lastGuess.correct ? "correct" : "wrong"}>
          {lastGuess.correct ? "✓" : "✗"} {lastGuess.word}
        </p>
      )}
      {game.done && <p className="done">🎉 Done! You reached round {game.round - 1}.</p>}
    </main>
  );
}
