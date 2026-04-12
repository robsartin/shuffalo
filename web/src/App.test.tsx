import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { App } from "./App";

describe("App — start screen", () => {
  test("start button is disabled until exactly 4 letters are entered", () => {
    render(<App />);
    const input = screen.getByPlaceholderText("arts") as HTMLInputElement;
    const button = screen.getByRole("button", { name: /start/i });

    expect(button).toBeDisabled();

    fireEvent.change(input, { target: { value: "ar" } });
    expect(button).toBeDisabled();

    fireEvent.change(input, { target: { value: "arts" } });
    expect(button).toBeEnabled();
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
    fireEvent.change(screen.getByPlaceholderText("arts"), { target: { value: "arts" } });
    fireEvent.click(screen.getByRole("button", { name: /start/i }));

    await screen.findByText(/round 4/i);

    fireEvent.click(screen.getByRole("button", { name: /hint/i }));

    await waitFor(() => {
      expect(screen.getByText(/hint: A/i)).toBeInTheDocument();
    });
  });
});
