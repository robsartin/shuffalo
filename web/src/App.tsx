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

async function createGame(): Promise<GameState> {
  const response = await fetch("/api/games", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({}),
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

function shuffleLetters(bag: string): string[] {
  const letters = bag.split("");
  for (let i = letters.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [letters[i], letters[j]] = [letters[j], letters[i]];
  }
  return letters;
}

export function App() {
  const [game, setGame] = useState<Game | null>(null);
  const [wheel, setWheel] = useState<string[]>([]);
  const [selected, setSelected] = useState<string[]>([]);
  const [lastGuess, setLastGuess] = useState<
    { word: string; correct: boolean } | null
  >(null);
  const [hint, setHint] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const start = useCallback(async () => {
    setError(null);
    try {
      const state = await createGame();
      setGame({ ...state, done: false });
      setSelected([]);
      setLastGuess(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  }, []);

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
      .map((i) => wheel[parseInt(i, 10)])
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

  const removeAt = useCallback((pos: number) => {
    setSelected((prev) => prev.filter((_, i) => i !== pos));
  }, []);

  useEffect(() => {
    if (!game || game.done) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Backspace") {
        setSelected((prev) => prev.slice(0, -1));
        e.preventDefault();
        return;
      }
      if (e.key === "Enter") {
        submit();
        e.preventDefault();
        return;
      }
      const key = e.key.toLowerCase();
      if (key.length !== 1 || !/[a-z]/.test(key)) return;
      setSelected((prev) => {
        for (let i = 0; i < wheel.length; i++) {
          if (wheel[i].toLowerCase() === key && !prev.includes(String(i))) {
            return [...prev, String(i)];
          }
        }
        return prev;
      });
      e.preventDefault();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [game, wheel, submit]);

  const reshuffle = useCallback(() => {
    if (game) setWheel(shuffleLetters(game.bag));
  }, [game]);

  useEffect(() => {
    // New bag → scramble the wheel + clear guess/hint feedback.
    if (game) {
      setWheel(shuffleLetters(game.bag));
      setLastGuess(null);
      setHint(null);
      setSelected([]);
    }
  }, [game?.bag]);

  if (!game) {
    return (
      <main className="start">
        <h1>Shuffalo</h1>
        <p>Click start — the server picks a 4-letter seed and builds a chain.</p>
        <button onClick={start}>Start</button>
        {error && <p className="error">{error}</p>}
      </main>
    );
  }

  const emptySlots = Math.max(0, game.round - selected.length);
  return (
    <main className="game">
      <h1>Shuffalo</h1>
      <p className="round">
        Round {game.round} — guess a {game.round}-letter word
      </p>
      <div className="guess" aria-label="your guess">
        {selected.map((idx, pos) => {
          const letter = wheel[parseInt(idx, 10)].toUpperCase();
          return (
            <button
              key={pos}
              className="slot filled"
              onClick={() => removeAt(pos)}
              aria-label={`remove ${letter} at position ${pos}`}
            >
              {letter}
            </button>
          );
        })}
        {Array.from({ length: emptySlots }).map((_, i) => (
          <span key={`e-${i}`} className="slot empty">
            _
          </span>
        ))}
      </div>
      <ul className="wheel">
        {wheel.map((letter, i) => {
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
      <div className="actions">
        <button onClick={() => setSelected([])} disabled={selected.length === 0}>
          Clear
        </button>
        <button onClick={reshuffle} disabled={game.done}>
          Shuffle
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
