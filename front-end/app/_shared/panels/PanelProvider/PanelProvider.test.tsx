// @vitest-environment jsdom
import { act, cleanup, renderHook } from "@testing-library/react";
import { createElement, type ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import PanelProvider from "./PanelProvider";
import { usePanels } from "./usePanels";

function wrapper({ children }: { children: ReactNode }) {
  return createElement(PanelProvider, null, children);
}

function renderPanels() {
  return renderHook(() => usePanels(), { wrapper });
}

afterEach(() => {
  cleanup();
  document.documentElement.style.overflow = "";
});

describe("PanelProvider", () => {
  it("começa sem painel e com a rolagem livre", () => {
    const { result } = renderPanels();

    expect(result.current.layer).toBeNull();
    expect(result.current.requestedAccountView).toBeNull();
    expect(document.documentElement.style.overflow).toBe("");
  });

  it("deixa um painel aberto por vez: abrir os Ajustes com a conta aberta troca", () => {
    const { result } = renderPanels();

    act(() => result.current.open("account"));
    expect(result.current.layer).toBe("account");

    act(() => result.current.open("settings"));
    expect(result.current.layer).toBe("settings");
    expect(document.documentElement.style.overflow).toBe("hidden");
  });

  it("toggle fecha o mesmo painel e troca para outro", () => {
    const { result } = renderPanels();

    act(() => result.current.toggle("menu"));
    expect(result.current.layer).toBe("menu");
    act(() => result.current.toggle("account"));
    expect(result.current.layer).toBe("account");
    act(() => result.current.toggle("account"));
    expect(result.current.layer).toBeNull();
  });

  it("openAccountView abre a conta na tela pedida e consumeAccountView apaga o pedido", () => {
    const { result } = renderPanels();

    act(() => result.current.openAccountView("signUp"));
    expect(result.current.layer).toBe("account");
    expect(result.current.requestedAccountView).toBe("signUp");

    act(() => result.current.consumeAccountView());
    expect(result.current.requestedAccountView).toBeNull();
    expect(result.current.layer).toBe("account");
  });

  it("trava a rolagem do <html> com um painel aberto e a devolve ao fechar", () => {
    const { result } = renderPanels();

    act(() => result.current.open("settings"));
    expect(document.documentElement.style.overflow).toBe("hidden");

    act(() => result.current.close());
    expect(result.current.layer).toBeNull();
    expect(document.documentElement.style.overflow).toBe("");
  });

  it("desmontar com um painel aberto também devolve a rolagem", () => {
    const { result, unmount } = renderPanels();

    act(() => result.current.open("account"));
    expect(document.documentElement.style.overflow).toBe("hidden");

    unmount();
    expect(document.documentElement.style.overflow).toBe("");
  });

  it("usePanels fora do PanelProvider é erro de montagem", () => {
    // O React registra o erro no console antes de repassá-lo; aqui ele é esperado.
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    expect(() => renderHook(() => usePanels())).toThrow(
      "usePanels precisa estar dentro do PanelProvider",
    );
  });
});
