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
