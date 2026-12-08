// @vitest-environment jsdom
import { cleanup, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useRefreshOnReturn } from "./useRefreshOnReturn";

let visibility: DocumentVisibilityState = "visible";

/* A aba volta (ou some): o navegador muda visibilityState e avisa. */
function setVisibility(value: DocumentVisibilityState): void {
  visibility = value;
  document.dispatchEvent(new Event("visibilitychange"));
}

beforeEach(() => {
  vi.useFakeTimers();
  visibility = "visible";
  vi.spyOn(document, "visibilityState", "get").mockImplementation(() => visibility);
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe("useRefreshOnReturn", () => {
  it("a aba que volta a aparecer pede os dados de novo", () => {
    const refresh = vi.fn();
    renderHook(() => useRefreshOnReturn(refresh, true));

    setVisibility("hidden");
    vi.advanceTimersByTime(5000);
    setVisibility("visible");

    expect(refresh).toHaveBeenCalledTimes(1);
  });

  it("a janela que ganha o foco também (duas janelas lado a lado, as duas visíveis)", () => {
    const refresh = vi.fn();
    renderHook(() => useRefreshOnReturn(refresh, true));

    vi.advanceTimersByTime(5000);
    window.dispatchEvent(new Event("focus"));

    expect(refresh).toHaveBeenCalledTimes(1);
  });

  it("a volta que dispara foco e visibilidade juntos pede uma vez só", () => {
    const refresh = vi.fn();
    renderHook(() => useRefreshOnReturn(refresh, true));

    setVisibility("hidden");
    vi.advanceTimersByTime(5000);
    setVisibility("visible");
    window.dispatchEvent(new Event("focus"));

    expect(refresh).toHaveBeenCalledTimes(1);
  });

  it("logo depois de abrir a página não pede de novo (ela acabou de buscar)", () => {
    const refresh = vi.fn();
    renderHook(() => useRefreshOnReturn(refresh, true));

    window.dispatchEvent(new Event("focus"));

    expect(refresh).not.toHaveBeenCalled();
  });

  it("a aba que some não pede nada", () => {
    const refresh = vi.fn();
    renderHook(() => useRefreshOnReturn(refresh, true));

    vi.advanceTimersByTime(5000);
    setVisibility("hidden");

    expect(refresh).not.toHaveBeenCalled();
  });

  it("desligado, não escuta", () => {
    const refresh = vi.fn();
    renderHook(() => useRefreshOnReturn(refresh, false));

    vi.advanceTimersByTime(5000);
    setVisibility("visible");
    window.dispatchEvent(new Event("focus"));

    expect(refresh).not.toHaveBeenCalled();
  });
});
