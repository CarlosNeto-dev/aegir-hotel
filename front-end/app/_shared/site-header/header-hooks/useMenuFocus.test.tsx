// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { useRef } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useMenuFocus } from "./useMenuFocus";

const close = vi.fn();
let mediaListener: ((event: { matches: boolean }) => void) | null = null;

function Menu({ isOpen }: { isOpen: boolean }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  useMenuFocus({
    isOpen,
    containerRef,
    buttonRef,
    close,
    initialFocus: "[data-start]",
    desktopQuery: "(min-width: 880px)",
  });

  return (
    <div ref={containerRef}>
      <button ref={buttonRef} type="button">
        Menu
      </button>
      {isOpen && (
        <>
          <a href="/a" data-start="">
            A
          </a>
          <button type="button" tabIndex={-1}>
            Longe
          </button>
          <button type="button" disabled>
            Desligado
          </button>
          <a href="/b">B</a>
        </>
      )}
    </div>
  );
}

beforeEach(() => {
  close.mockReset();
  mediaListener = null;
  vi.stubGlobal("matchMedia", () => ({
    matches: false,
    addEventListener: (_: string, listener: typeof mediaListener) => {
      mediaListener = listener;
    },
    removeEventListener: () => {
      mediaListener = null;
    },
  }));
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("useMenuFocus", () => {
  it("ao abrir, o foco vai para o item inicial", () => {
    render(<Menu isOpen />);
    expect(document.activeElement).toBe(screen.getByRole("link", { name: "A" }));
  });

  it("Esc fecha", () => {
    render(<Menu isOpen />);
    fireEvent.keyDown(document, { key: "Escape" });
    expect(close).toHaveBeenCalled();
  });

  it("Tab no último volta ao botão Menu, pulando o que o Tab não alcança", () => {
    render(<Menu isOpen />);
    const last = screen.getByRole("link", { name: "B" });
    last.focus();

    fireEvent.keyDown(document, { key: "Tab" });
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Menu" }));
  });

  it("Shift+Tab no primeiro vai para o último", () => {
    render(<Menu isOpen />);
    screen.getByRole("button", { name: "Menu" }).focus();

    fireEvent.keyDown(document, { key: "Tab", shiftKey: true });
    expect(document.activeElement).toBe(screen.getByRole("link", { name: "B" }));
  });

  it("ao fechar com o foco no menu, o foco volta para o botão", () => {
    const { rerender } = render(<Menu isOpen />);
    rerender(<Menu isOpen={false} />);
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Menu" }));
  });

  it("a janela cresce até a pílula de computador: o menu fecha", () => {
    render(<Menu isOpen />);
    act(() => mediaListener?.({ matches: true }));
    expect(close).toHaveBeenCalled();
  });
});
