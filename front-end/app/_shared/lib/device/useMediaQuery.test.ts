// @vitest-environment jsdom
import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useMediaQuery } from "./useMediaQuery";

const QUERY = "(hover: hover) and (pointer: fine)";

/*
 * Um matchMedia falso que lembra os ouvintes de "change", para o teste mudar
 * a resposta da tela e avisar como o navegador faz.
 */
function fakeScreen(initial: boolean) {
  let matches = initial;
  const listeners = new Set<() => void>();
  const remove = vi.fn((_type: string, listener: () => void) => {
    listeners.delete(listener);
  });

  vi.stubGlobal("matchMedia", (query: string) => ({
    get matches() {
      return matches;
    },
    media: query,
    addEventListener: (_type: string, listener: () => void) => {
      listeners.add(listener);
    },
    removeEventListener: remove,
  }));

  return {
    remove,
    listeners,
    change(next: boolean) {
      matches = next;
      act(() => {
        listeners.forEach((listener) => listener());
      });
    },
  };
}

afterEach(() => {
  cleanup();
});

describe("useMediaQuery", () => {
  it("devolve a resposta da tela", () => {
    fakeScreen(true);

    expect(renderHook(() => useMediaQuery(QUERY)).result.current).toBe(true);
  });

  it("acompanha o change da media query", () => {
    const screen = fakeScreen(false);
    const { result } = renderHook(() => useMediaQuery(QUERY));

    screen.change(true);
    expect(result.current).toBe(true);

    screen.change(false);
    expect(result.current).toBe(false);
  });

  it("na hidratação começa em false (como no servidor), sem erro do React", () => {
    fakeScreen(true);
    const consoleError = vi.spyOn(console, "error");
    const seen: boolean[] = [];

    const { result } = renderHook(
      () => {
        const match = useMediaQuery(QUERY);
        seen.push(match);
        return match;
      },
      { hydrate: true },
    );

    expect(seen[0]).toBe(false);
    expect(result.current).toBe(true);
    expect(consoleError).not.toHaveBeenCalled();
  });

  it("desliga o ouvinte ao desmontar", () => {
    const screen = fakeScreen(false);
    const { unmount } = renderHook(() => useMediaQuery(QUERY));

    unmount();

    expect(screen.remove).toHaveBeenCalled();
    expect(screen.listeners.size).toBe(0);
  });
});
