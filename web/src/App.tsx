import { useCallback, useEffect, useMemo, useState } from "react";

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

function firstEmpty(slots: (number | null)[], from: number): number {
  for (let i = from; i < slots.length; i++) if (slots[i] === null) return i;
  for (let i = 0; i < from; i++) if (slots[i] === null) return i;
  return -1;
}

export function App() {
  const [game, setGame] = useState<Game | null>(null);
  const [wheel, setWheel] = useState<string[]>([]);
  const [slots, setSlots] = useState<(number | null)[]>([]);
  const [cursor, setCursor] = useState(0);
  const [lastGuess, setLastGuess] = useState<
    { word: string; correct: boolean } | null
  >(null);
  const [hint, setHint] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const usedWheelIndices = useMemo(
    () => new Set(slots.filter((s): s is number => s !== null)),
    [slots],
  );

  const start = useCallback(async () => {
    setError(null);
    try {
      const state = await createGame();
      setGame({ ...state, done: false });
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  }, []);

  const clickWheelLetter = useCallback(
    (idx: number) => {
      if (!game || game.done) return;
      if (usedWheelIndices.has(idx)) {
        // Already on the board — clicking unselects it from its slot.
        setSlots((prev) => {
          const next = prev.slice();
          const slot = next.findIndex((s) => s === idx);
          if (slot >= 0) next[slot] = null;
          return next;
        });
        return;
      }
      // Place at cursor; advance cursor to next empty slot.
      setSlots((prev) => {
        const next = prev.slice();
        const target = prev[cursor] === null ? cursor : firstEmpty(prev, cursor);
        if (target < 0) return prev;
        next[target] = idx;
        return next;
      });
      setCursor((c) => {
        const after = firstEmpty(
          slots.map((s, i) => (i === (slots[c] === null ? c : firstEmpty(slots, c)) ? 0 : s)),
          c + 1,
        );
        return after < 0 ? c : after;
      });
    },
    [game, slots, cursor, usedWheelIndices],
  );

  const submit = useCallback(async () => {
    if (!game) return;
    if (slots.some((s) => s === null)) return;
    const word = slots
      .map((i) => wheel[i as number])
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
    }
  }, [game, slots, wheel]);

  const requestHint = useCallback(async () => {
    if (!game) return;
    const letter = await fetchHint(game.game_id, 0);
    if (letter) setHint(letter);
  }, [game]);

  const clickSlot = useCallback((pos: number) => {
    setSlots((prev) => {
      if (prev[pos] === null) return prev;
      const next = prev.slice();
      next[pos] = null;
      return next;
    });
    setCursor(pos);
  }, []);

  const clearAll = useCallback(() => {
    setSlots((prev) => prev.map(() => null));
    setCursor(0);
  }, []);

  useEffect(() => {
    if (!game || game.done) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Backspace") {
        setSlots((prev) => {
          const next = prev.slice();
          const c = cursor;
          // Prefer erasing at cursor-1 (standard backspace); fall back to last filled.
          let target = c > 0 ? c - 1 : -1;
          if (target >= 0 && prev[target] === null) {
            // cursor is just after a gap — find previous filled slot.
            for (let i = target; i >= 0; i--) {
              if (prev[i] !== null) {
                target = i;
                break;
              }
            }
            if (prev[target] === null) target = -1;
          }
          if (target < 0) return prev;
          next[target] = null;
          setCursor(target);
          return next;
        });
        e.preventDefault();
        return;
      }
      if (e.key === "Enter") {
        submit();
        e.preventDefault();
        return;
      }
      if (e.key === "ArrowLeft") {
        setCursor((c) => Math.max(0, c - 1));
        e.preventDefault();
        return;
      }
      if (e.key === "ArrowRight") {
        setCursor((c) => Math.min(slots.length - 1, c + 1));
        e.preventDefault();
        return;
      }
      const key = e.key.toLowerCase();
      if (key.length !== 1 || !/[a-z]/.test(key)) return;
      setSlots((prev) => {
        // Find an unused wheel letter matching the key.
        const used = new Set(prev.filter((s): s is number => s !== null));
        let matchIdx = -1;
        for (let i = 0; i < wheel.length; i++) {
          if (wheel[i].toLowerCase() === key && !used.has(i)) {
            matchIdx = i;
            break;
          }
        }
        if (matchIdx < 0) return prev;
        const next = prev.slice();
        const target = prev[cursor] === null ? cursor : firstEmpty(prev, cursor);
        if (target < 0) return prev;
        next[target] = matchIdx;
        const newCursor = firstEmpty(next, target + 1);
        setCursor(newCursor < 0 ? target : newCursor);
        return next;
      });
      e.preventDefault();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [game, wheel, cursor, slots.length, submit]);

  const reshuffle = useCallback(() => {
    if (game) setWheel(shuffleLetters(game.bag));
  }, [game]);

  useEffect(() => {
    // New bag → scramble the wheel + reset the input state.
    if (game) {
      setWheel(shuffleLetters(game.bag));
      setSlots(Array(game.round).fill(null));
      setCursor(0);
      setLastGuess(null);
      setHint(null);
    }
  }, [game?.bag, game?.round]);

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

  const filledCount = slots.filter((s) => s !== null).length;
  const canSubmit = filledCount === game.round && !game.done;

  return (
    <main className="game">
      <h1>Shuffalo</h1>
      <p className="round">
        Round {game.round} — guess a {game.round}-letter word
      </p>
      <div className="guess" aria-label="your guess">
        {slots.map((s, pos) => {
          const letter = s !== null ? wheel[s].toUpperCase() : null;
          const isCursor = pos === cursor;
          if (letter !== null) {
            return (
              <button
                key={pos}
                className={`slot filled${isCursor ? " cursor" : ""}`}
                onClick={() => clickSlot(pos)}
                aria-label={`remove ${letter} at position ${pos}`}
              >
                {letter}
              </button>
            );
          }
          return (
            <button
              key={pos}
              className={`slot empty${isCursor ? " cursor" : ""}`}
              onClick={() => setCursor(pos)}
              aria-label={`focus position ${pos}`}
            >
              _
            </button>
          );
        })}
      </div>
      <ul className="wheel">
        {wheel.map((letter, i) => {
          const on = usedWheelIndices.has(i);
          return (
            <li key={i}>
              <button
                onClick={() => clickWheelLetter(i)}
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
        <button onClick={clearAll} disabled={filledCount === 0}>
          Clear
        </button>
        <button onClick={reshuffle} disabled={game.done}>
          Shuffle
        </button>
        <button onClick={requestHint} disabled={game.done}>
          Hint
        </button>
        <button onClick={submit} disabled={!canSubmit}>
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
