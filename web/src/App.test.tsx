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
          return new Response(JSON.stringify({ letter: "a" }), { status: 200 });
        }
        throw new Error("unexpected fetch: " + url);
      }),
    );
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  test("clicking Hint calls the API and reveals a letter", async () => {
    render(<App />);
    fireEvent.click(screen.getByRole("button", { name: /start/i }));

    await screen.findByText(/round 4/i);

    fireEvent.click(screen.getByRole("button", { name: /hint/i }));

    await waitFor(() => {
      expect(screen.getByText(/hint: A/i)).toBeInTheDocument();
    });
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
