import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { App } from "./App";

describe("App — start screen", () => {
  test("start screen shows a single Start button and no seed input", () => {
    render(<App />);
    expect(screen.queryByPlaceholderText("arts")).toBeNull();
    expect(screen.getByRole("button", { name: /start/i })).toBeEnabled();
  });
});

describe("App — hint flow", () => {
  beforeEach(() => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string) => {
        if (url === "/api/games") {
          return new Response(
            JSON.stringify({ game_id: "g-1", bag: "arts", round: 4, max_length: 9 }),
            { status: 201 },
          );
        }
        if (url.includes("/hint")) {
          return new Response(JSON.stringify({ letter: "a", position: 0 }), { status: 200 });
        }
        throw new Error("unexpected fetch: " + url);
      }),
    );
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  test("clicking Hint places the revealed letter in its slot and locks it", async () => {
    render(<App />);
    fireEvent.click(screen.getByRole("button", { name: /start/i }));

    await screen.findByText(/round 4/i);

    fireEvent.click(screen.getByRole("button", { name: /hint/i }));

    await waitFor(() => {
      // The hint letter 'A' is locked at position 0.
      expect(
        screen.getByRole("button", { name: "hinted A at position 0" }),
      ).toBeInTheDocument();
    });

    // The locked slot is disabled — clicking shouldn't offer a remove affordance.
    expect(screen.getByRole("button", { name: "hinted A at position 0" })).toBeDisabled();
  });
});

describe("App — completed rounds ladder", () => {
  beforeEach(() => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string, init?: RequestInit) => {
        if (url === "/api/games") {
          return new Response(
            JSON.stringify({ game_id: "g-1", bag: "arts", round: 4, max_length: 9 }),
            { status: 201 },
          );
        }
        if (url.endsWith("/guess") && init) {
          return new Response(
            JSON.stringify({ correct: true, bag: "aster", round: 5, done: false }),
            { status: 200 },
          );
        }
        return new Response("{}", { status: 200 });
      }),
    );
  });
  afterEach(() => vi.unstubAllGlobals());

  test("a correct guess adds the word to the completed ladder", async () => {
    render(<App />);
    fireEvent.click(screen.getByRole("button", { name: /start/i }));
    await screen.findByText(/round 4/i);

    fireEvent.keyDown(window, { key: "a" });
    fireEvent.keyDown(window, { key: "r" });
    fireEvent.keyDown(window, { key: "t" });
    fireEvent.keyDown(window, { key: "s" });

    // Wait for Submit to be enabled — React 18 may not flush the keyDown
    // state updates synchronously, leaving the button momentarily disabled.
    const submitBtn = await waitFor(() => {
      const btn = screen.getByRole("button", { name: /submit/i });
      expect(btn).not.toBeDisabled();
      return btn;
    });
    fireEvent.click(submitBtn);

    const ladder = await screen.findByLabelText(/completed rounds/i, {}, { timeout: 8000 });
    expect(ladder).toHaveTextContent(/4.*ARTS/);
  });

  test("letters the user typed in a correct guess are shaded as user, not hinted", async () => {
    render(<App />);
    fireEvent.click(screen.getByRole("button", { name: /start/i }));
    await screen.findByText(/round 4/i);

    fireEvent.keyDown(window, { key: "a" });
    fireEvent.keyDown(window, { key: "r" });
    fireEvent.keyDown(window, { key: "t" });
    fireEvent.keyDown(window, { key: "s" });

    const submitBtn = await waitFor(() => {
      const btn = screen.getByRole("button", { name: /submit/i });
      expect(btn).not.toBeDisabled();
      return btn;
    });
    fireEvent.click(submitBtn);

    // findBy waits until the ladder appears (covers CI timing jitter).
    const ladder = await screen.findByLabelText(/completed rounds/i, {}, { timeout: 8000 });
    expect(ladder.querySelectorAll(".chain-letter.user")).toHaveLength(4);
    expect(ladder.querySelectorAll(".chain-letter.hinted")).toHaveLength(0);
  });
});

describe("App — Shuffle and incorrect Submit clear the current guess", () => {
  beforeEach(() => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string, init?: RequestInit) => {
        if (url === "/api/games") {
          return new Response(
            JSON.stringify({ game_id: "g-1", bag: "arts", round: 4, max_length: 9 }),
            { status: 201 },
          );
        }
        if (url.endsWith("/guess") && init) {
          return new Response(
            JSON.stringify({ correct: false, bag: "arts", round: 4, done: false }),
            { status: 200 },
          );
        }
        return new Response("{}", { status: 200 });
      }),
    );
  });
  afterEach(() => vi.unstubAllGlobals());

  test("Shuffle clears the current guess", async () => {
    render(<App />);
    fireEvent.click(screen.getByRole("button", { name: /start/i }));
    await screen.findByText(/round 4/i);
    fireEvent.keyDown(window, { key: "a" });
    fireEvent.keyDown(window, { key: "r" });
    fireEvent.click(screen.getByRole("button", { name: /shuffle/i }));

    // All four slots are empty after Shuffle.
    for (const pos of [0, 1, 2, 3]) {
      expect(screen.getByRole("button", { name: `focus position ${pos}` })).toBeInTheDocument();
    }
  });

  test("incorrect Submit clears the current guess", async () => {
    render(<App />);
    fireEvent.click(screen.getByRole("button", { name: /start/i }));
    await screen.findByText(/round 4/i);
    fireEvent.keyDown(window, { key: "a" });
    fireEvent.keyDown(window, { key: "r" });
    fireEvent.keyDown(window, { key: "t" });
    fireEvent.keyDown(window, { key: "s" });
    fireEvent.click(screen.getByRole("button", { name: /submit/i }));

    await waitFor(() => {
      expect(screen.getByRole("button", { name: "focus position 0" })).toBeInTheDocument();
    });
  });
});

describe("App — game ends after the 9-letter round", () => {
  beforeEach(() => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string, init?: RequestInit) => {
        if (url === "/api/games") {
          return new Response(
            JSON.stringify({ game_id: "g-1", bag: "arts", round: 4, max_length: 4 }),
            { status: 201 },
          );
        }
        if (url.endsWith("/guess") && init) {
          return new Response(
            JSON.stringify({ correct: true, bag: null, round: 5, done: true }),
            { status: 200 },
          );
        }
        return new Response("{}", { status: 200 });
      }),
    );
  });
  afterEach(() => vi.unstubAllGlobals());

  test("when the final round is guessed, the game view stops rendering", async () => {
    render(<App />);
    fireEvent.click(screen.getByRole("button", { name: /start/i }));
    await screen.findByText(/round 4/i);

    fireEvent.keyDown(window, { key: "a" });
    fireEvent.keyDown(window, { key: "r" });
    fireEvent.keyDown(window, { key: "t" });
    fireEvent.keyDown(window, { key: "s" });
    fireEvent.click(screen.getByRole("button", { name: /submit/i }));

    await waitFor(() => {
      expect(screen.getByText(/full chain/i)).toBeInTheDocument();
    });
    // No more interactive slots, wheel, hint, or submit — game view is gone.
    expect(screen.queryByRole("button", { name: /hint/i })).toBeNull();
    expect(screen.queryByRole("button", { name: /submit/i })).toBeNull();
    expect(screen.queryByLabelText(/available letters/i)).toBeNull();
    // But a New game button is offered.
    expect(screen.getByRole("button", { name: /new game/i })).toBeInTheDocument();
  });
});

describe("App — locked hints survive wrong Submit", () => {
  beforeEach(() => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string, init?: RequestInit) => {
        if (url === "/api/games") {
          return new Response(
            JSON.stringify({ game_id: "g-1", bag: "arts", round: 4, max_length: 9 }),
            { status: 201 },
          );
        }
        if (url.endsWith("/hint")) {
          return new Response(JSON.stringify({ letter: "a", position: 0 }), { status: 200 });
        }
        if (url.endsWith("/guess") && init) {
          return new Response(
            JSON.stringify({ correct: false, bag: "arts", round: 4, done: false }),
            { status: 200 },
          );
        }
        return new Response("{}", { status: 200 });
      }),
    );
  });
  afterEach(() => vi.unstubAllGlobals());

  test("a locked hint slot stays locked after a wrong Submit", async () => {
    render(<App />);
    fireEvent.click(screen.getByRole("button", { name: /start/i }));
    await screen.findByText(/round 4/i);

    fireEvent.click(screen.getByRole("button", { name: /hint/i }));
    await screen.findByRole("button", { name: "hinted A at position 0" });

    // Fill the other 3 letters and submit — the stub returns correct:false.
    fireEvent.keyDown(window, { key: "r" });
    fireEvent.keyDown(window, { key: "t" });
    fireEvent.keyDown(window, { key: "s" });
    fireEvent.click(screen.getByRole("button", { name: /submit/i }));

    await waitFor(() => {
      // User letters cleared — positions 1/2/3 are now focusable empties.
      expect(screen.getByRole("button", { name: "focus position 1" })).toBeInTheDocument();
    });

    // But the hinted A is still locked at position 0.
    expect(screen.getByRole("button", { name: "hinted A at position 0" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "hinted A at position 0" })).toBeDisabled();
  });
});

describe("App — keyboard + entry-area editing", () => {
  beforeEach(() => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string) => {
        if (url === "/api/games") {
          return new Response(
            JSON.stringify({ game_id: "g-1", bag: "arts", round: 4, max_length: 9 }),
            { status: 201 },
          );
        }
        return new Response("{}", { status: 200 });
      }),
    );
  });
  afterEach(() => vi.unstubAllGlobals());

  test("typing a letter available on the wheel adds it to the guess", async () => {
    render(<App />);
    fireEvent.click(screen.getByRole("button", { name: /start/i }));
    await screen.findByText(/round 4/i);

    fireEvent.keyDown(window, { key: "a" });

    expect(screen.getByLabelText(/your guess/i)).toHaveTextContent(/^A/);
  });

  test("pressing Backspace removes the last selected letter", async () => {
    render(<App />);
    fireEvent.click(screen.getByRole("button", { name: /start/i }));
    await screen.findByText(/round 4/i);

    fireEvent.keyDown(window, { key: "a" });
    fireEvent.keyDown(window, { key: "r" });
    expect(screen.getByLabelText(/your guess/i)).toHaveTextContent("AR");

    fireEvent.keyDown(window, { key: "Backspace" });
    expect(screen.getByLabelText(/your guess/i)).toHaveTextContent(/^A[^R]/);
  });

  test("ArrowLeft moves the cursor back to an earlier empty slot", async () => {
    render(<App />);
    fireEvent.click(screen.getByRole("button", { name: /start/i }));
    await screen.findByText(/round 4/i);

    // ArrowRight twice moves cursor 0 -> 2; ArrowLeft once moves it back to 1.
    fireEvent.keyDown(window, { key: "ArrowRight" });
    fireEvent.keyDown(window, { key: "ArrowRight" });
    fireEvent.keyDown(window, { key: "ArrowLeft" });

    // The button for position 1 should have the cursor class.
    const pos1 = screen.getByRole("button", { name: "focus position 1" });
    expect(pos1).toHaveClass("cursor");
  });

  test("ArrowRight moves the cursor forward", async () => {
    render(<App />);
    fireEvent.click(screen.getByRole("button", { name: /start/i }));
    await screen.findByText(/round 4/i);

    // Cursor starts at position 0; ArrowRight twice puts it at position 2.
    fireEvent.keyDown(window, { key: "ArrowRight" });
    fireEvent.keyDown(window, { key: "ArrowRight" });
    // Typing now fills position 2 first (from cursor), not position 0.
    fireEvent.keyDown(window, { key: "t" });

    expect(screen.getByRole("button", { name: "focus position 0" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "focus position 1" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "remove T at position 2" })).toBeInTheDocument();
  });

  test("typing skips locked hint slots", async () => {
    vi.unstubAllGlobals();
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string) => {
        if (url === "/api/games") {
          return new Response(
            JSON.stringify({ game_id: "g-1", bag: "arts", round: 4, max_length: 9 }),
            { status: 201 },
          );
        }
        if (url.endsWith("/hint")) {
          return new Response(JSON.stringify({ letter: "r", position: 1 }), { status: 200 });
        }
        return new Response("{}", { status: 200 });
      }),
    );

    render(<App />);
    fireEvent.click(screen.getByRole("button", { name: /start/i }));
    await screen.findByText(/round 4/i);

    fireEvent.click(screen.getByRole("button", { name: /hint/i }));
    await screen.findByRole("button", { name: "hinted R at position 1" });

    fireEvent.keyDown(window, { key: "a" });
    fireEvent.keyDown(window, { key: "t" });
    fireEvent.keyDown(window, { key: "s" });

    expect(screen.getByRole("button", { name: "remove A at position 0" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "hinted R at position 1" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "remove T at position 2" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "remove S at position 3" })).toBeInTheDocument();
  });

  test("clicking a filled slot clears only that position (gap-preserving)", async () => {
    render(<App />);
    fireEvent.click(screen.getByRole("button", { name: /start/i }));
    await screen.findByText(/round 4/i);

    fireEvent.keyDown(window, { key: "a" });
    fireEvent.keyDown(window, { key: "r" });
    fireEvent.keyDown(window, { key: "t" });

    // Click the "R" at position 1 — it becomes an empty slot; A and T stay put.
    fireEvent.click(screen.getByRole("button", { name: "remove R at position 1" }));

    // After the click, position 1 is empty and carries the "focus position 1" label.
    expect(screen.getByRole("button", { name: "focus position 1" })).toBeInTheDocument();
    // A at position 0 and T at position 2 both remain.
    expect(screen.getByRole("button", { name: "remove A at position 0" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "remove T at position 2" })).toBeInTheDocument();
  });
});
