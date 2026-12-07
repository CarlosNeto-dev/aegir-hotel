// @vitest-environment jsdom
import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { HINT_IDLE_MS, useIdleHint } from "./useIdleHint";

function press(): void {
  act(() => {
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }));
  });
}

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe("useIdleHint", () => {
  it("mostra a dica até a primeira tecla, e esconde com ela", () => {
    const { result } = renderHook(() => useIdleHint());
    expect(result.current).toBe(true);

    press();

    expect(result.current).toBe(false);
  });

  it("volta depois do tempo parado, e cada tecla recomeça a conta", () => {
    const { result } = renderHook(() => useIdleHint());
    press();

    act(() => vi.advanceTimersByTime(HINT_IDLE_MS - 1000));
    press();
    act(() => vi.advanceTimersByTime(HINT_IDLE_MS - 1000));
    expect(result.current).toBe(false);

    act(() => vi.advanceTimersByTime(1000));
    expect(result.current).toBe(true);
  });
});
