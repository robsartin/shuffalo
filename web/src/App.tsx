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

async function fetchHint(gameId: string): Promise<{ letter: string; position: number } | null> {
  const response = await fetch(`/api/games/${gameId}/hint`);
  if (!response.ok) return null;
  return response.json();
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
  const [lockedSlots, setLockedSlots] = useState<Set<number>>(new Set());
  const [completed, setCompleted] = useState<
    { word: string; hinted: Set<number> }[]
  >([]);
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
      setCompleted([]);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  }, []);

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
      const hintedSnapshot = new Set(lockedSlots);
      setCompleted((prev) => [...prev, { word, hinted: hintedSnapshot }]);
      setGame({
        ...game,
        round: result.round,
        bag: result.bag ?? game.bag,
        done: result.done,
      });
    } else {
      // Wrong guess — clear the user's letters but keep locked hints.
      setSlots((prev) => prev.map((s, i) => (lockedSlots.has(i) ? s : null)));
      let firstUnlocked = 0;
      while (firstUnlocked < slots.length && lockedSlots.has(firstUnlocked)) {
        firstUnlocked += 1;
      }
      setCursor(firstUnlocked < slots.length ? firstUnlocked : 0);
    }
  }, [game, slots, wheel, lockedSlots]);

  // (keep submit's dep list stable; lockedSlots is already included above)


  const requestHint = useCallback(async () => {
    if (!game) return;
    const reveal = await fetchHint(game.game_id);
    if (!reveal) return;
    setSlots((prev) => {
      // Find a wheel index for this letter that isn't already placed elsewhere.
      const used = new Set(
        prev
          .map((s, i) => (s !== null && i !== reveal.position ? s : null))
          .filter((v): v is number => v !== null),
      );
      let matchIdx = -1;
      for (let i = 0; i < wheel.length; i++) {
        if (wheel[i].toLowerCase() === reveal.letter.toLowerCase() && !used.has(i)) {
          matchIdx = i;
          break;
        }
      }
      if (matchIdx < 0) return prev;
      const next = prev.slice();
      next[reveal.position] = matchIdx;
      return next;
    });
    setLockedSlots((prev) => {
      const next = new Set(prev);
      next.add(reveal.position);
      return next;
    });
    // Move cursor to next empty unlocked slot.
    setCursor(() => {
      // We can't read updated slots synchronously; recompute off the current slots array.
      // Use the simplest heuristic: stay at current cursor; the input handlers will find
      // an empty slot when the user types.
      return cursor;
    });
  }, [game, wheel, cursor]);

  const clickSlot = useCallback(
    (pos: number) => {
      if (lockedSlots.has(pos)) return;
      setSlots((prev) => {
        if (prev[pos] === null) return prev;
        const next = prev.slice();
        next[pos] = null;
        return next;
      });
      setCursor(pos);
    },
    [lockedSlots],
  );

  const clearAll = useCallback(() => {
    setSlots((prev) => prev.map((s, i) => (lockedSlots.has(i) ? s : null)));
    setCursor(0);
  }, [lockedSlots]);

  useEffect(() => {
    if (!game || game.done) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Backspace") {
        setSlots((prev) => {
          const next = prev.slice();
          const c = cursor;
          // Prefer erasing at cursor-1 (standard backspace); fall back to last filled unlocked.
          let target = c > 0 ? c - 1 : -1;
          while (target >= 0 && (prev[target] === null || lockedSlots.has(target))) {
            target -= 1;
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
        // Don't write to locked slots; find an unlocked empty slot from cursor.
        const isWritable = (i: number) => !lockedSlots.has(i);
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
        let target = cursor;
        if (!(prev[target] === null && isWritable(target))) {
          target = firstEmpty(prev, cursor);
          while (target >= 0 && !isWritable(target)) {
            target = firstEmpty(prev, target + 1);
          }
        }
        if (target < 0) return prev;
        next[target] = matchIdx;
        let newCursor = firstEmpty(next, target + 1);
        while (newCursor >= 0 && !isWritable(newCursor)) {
          newCursor = firstEmpty(next, newCursor + 1);
        }
        setCursor(newCursor < 0 ? target : newCursor);
        return next;
      });
      e.preventDefault();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [game, wheel, cursor, slots.length, submit, lockedSlots]);

  const reshuffle = useCallback(() => {
    if (!game) return;
    setWheel(shuffleLetters(game.bag));
    setSlots((prev) => prev.map((s, i) => (lockedSlots.has(i) ? s : null)));
    setCursor(0);
  }, [game, lockedSlots]);

  useEffect(() => {
    // New bag → scramble the wheel + reset the input state + drop any locked hints.
    if (game) {
      setWheel(shuffleLetters(game.bag));
      setSlots(Array(game.round).fill(null));
      setCursor(0);
      setLastGuess(null);
      setLockedSlots(new Set());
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

  if (game.done) {
    return (
      <main className="game done">
        <h1>Shuffalo</h1>
        <p className="done">
          🎉 Full chain! Final word: <strong>{completed.at(-1)?.word.toUpperCase()}</strong>
        </p>
        <ol className="chain" aria-label="completed rounds">
          {completed.map((round, i) => (
            <li key={i}>
              <span className="chain-round">{4 + i}</span>
              <span className="chain-word">
                {round.word.split("").map((letter, pos) => (
                  <span
                    key={pos}
                    className={round.hinted.has(pos) ? "chain-letter hinted" : "chain-letter user"}
                  >
                    {letter.toUpperCase()}
                  </span>
                ))}
              </span>
            </li>
          ))}
        </ol>
        <div className="actions">
          <button onClick={start}>New game</button>
        </div>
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
          const locked = lockedSlots.has(pos);
          if (letter !== null) {
            const classes = ["slot", "filled"];
            if (isCursor) classes.push("cursor");
            if (locked) classes.push("locked");
            return (
              <button
                key={pos}
                className={classes.join(" ")}
                onClick={() => clickSlot(pos)}
                aria-label={
                  locked
                    ? `hinted ${letter} at position ${pos}`
                    : `remove ${letter} at position ${pos}`
                }
                disabled={locked}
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
      <ul className="wheel" aria-label="available letters">
        {wheel.map((letter, i) => {
          const on = usedWheelIndices.has(i);
          return (
            <li key={i} className={`tile ${on ? "on" : "off"}`} aria-hidden={on}>
              {letter.toUpperCase()}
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
      {lastGuess && (
        <p className={lastGuess.correct ? "correct" : "wrong"}>
          {lastGuess.correct ? "✓" : "✗"} {lastGuess.word}
        </p>
      )}
      {completed.length > 0 && (
        <ol className="chain" aria-label="completed rounds">
          {completed.map((round, i) => (
            <li key={i}>
              <span className="chain-round">{4 + i}</span>
              <span className="chain-word">
                {round.word.split("").map((letter, pos) => (
                  <span
                    key={pos}
                    className={round.hinted.has(pos) ? "chain-letter hinted" : "chain-letter user"}
                  >
                    {letter.toUpperCase()}
                  </span>
                ))}
              </span>
            </li>
          ))}
        </ol>
      )}
    </main>
  );
}
