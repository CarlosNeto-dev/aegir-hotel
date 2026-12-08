// @vitest-environment jsdom
import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { useTvMode as UseTvMode } from "./useTvMode";

const DESKTOP_UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 " +
  "(KHTML, like Gecko) Chrome/131.0 Safari/537.36";

const LG_TV_UA =
  "Mozilla/5.0 (Web0S; Linux/SmartTV) AppleWebKit/537.36 " +
  "(KHTML, like Gecko) Chrome/79.0 Safari/537.36 WebAppManager";

/*
 * Monta um aparelho falso (user agent e media queries vazias). O
 * unstubGlobals do vitest.config desfaz tudo depois de cada teste.
 */
function fakeDevice(userAgent: string): void {
  vi.stubGlobal("navigator", { userAgent, maxTouchPoints: 0 });
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: query === "(pointer: fine)",
    media: query,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
  }));
}

/*
 * Carrega o hook de novo, com a store do tipo de entrada zerada. Sem isso, o
 * "mouse" de um teste de computador vazaria para o teste da TV.
 */
async function loadHook(): Promise<typeof UseTvMode> {
  vi.resetModules();
  const module = await import("./useTvMode");

  return module.useTvMode;
}

/*
 * Troca o hash sem recarregar. O replaceState não dispara o hashchange
 * sozinho, então o evento vai à mão quando o teste pede.
 */
function setHash(hash: string, notify: boolean): void {
  window.history.replaceState(null, "", hash || window.location.pathname);
  if (!notify) return;
  act(() => {
    window.dispatchEvent(new Event("hashchange"));
  });
}

afterEach(() => {
  cleanup();
  document.documentElement.removeAttribute("data-tv-off");
  window.history.replaceState(null, "", "/");
});

/* A chave "Modo TV" dos Ajustes, carregada do mesmo módulo novo que o hook usa. */
async function loadSwitch(): Promise<(on: boolean) => void> {
  const module = await import("./tv-preview");
  return module.setTvMode;
}

describe("useTvMode", () => {
  it("fica desligado num computador sem #tv", async () => {
    fakeDevice(DESKTOP_UA);
    const useTvMode = await loadHook();

    expect(renderHook(() => useTvMode()).result.current).toBe(false);
  });

  it("liga com #tv no endereço desde o começo", async () => {
    fakeDevice(DESKTOP_UA);
    const useTvMode = await loadHook();
    setHash("#tv", false);

    expect(renderHook(() => useTvMode()).result.current).toBe(true);
  });

  it("acompanha o #tv que entra e sai depois de montar", async () => {
    fakeDevice(DESKTOP_UA);
    const useTvMode = await loadHook();
    const { result } = renderHook(() => useTvMode());

    setHash("#tv", true);
    expect(result.current).toBe(true);

    setHash("#suites", true);
    expect(result.current).toBe(false);
  });

  it("acompanha o #tv trocado por replaceState (o aviso do tv-script)", async () => {
    fakeDevice(DESKTOP_UA);
    const useTvMode = await loadHook();
    const { result } = renderHook(() => useTvMode());

    window.history.replaceState(null, "", "#tv");
    act(() => {
      window.dispatchEvent(new Event("aegir:urlchange"));
    });

    expect(result.current).toBe(true);
  });

  it("acompanha o voltar e o avançar (popstate)", async () => {
    fakeDevice(DESKTOP_UA);
    const useTvMode = await loadHook();
    setHash("#tv", false);
    const { result } = renderHook(() => useTvMode());

    window.history.replaceState(null, "", "/");
    act(() => {
      window.dispatchEvent(new PopStateEvent("popstate"));
    });

    expect(result.current).toBe(false);
  });

  it("liga numa TV de verdade, mesmo sem #tv", async () => {
    fakeDevice(LG_TV_UA);
    const useTvMode = await loadHook();

    expect(renderHook(() => useTvMode()).result.current).toBe(true);
  });

  it("numa TV de verdade, a chave Modo TV desliga e liga de novo", async () => {
    fakeDevice(LG_TV_UA);
    const useTvMode = await loadHook();
    const setTvMode = await loadSwitch();
    const { result } = renderHook(() => useTvMode());

    act(() => setTvMode(false));
    expect(result.current).toBe(false);

    act(() => setTvMode(true));
    expect(result.current).toBe(true);
  });

  it("num computador, a chave Modo TV liga pelo #tv", async () => {
    fakeDevice(DESKTOP_UA);
    const useTvMode = await loadHook();
    const setTvMode = await loadSwitch();
    const { result } = renderHook(() => useTvMode());

    act(() => setTvMode(true));
    expect(window.location.hash).toBe("#tv");
    expect(result.current).toBe(true);

    act(() => setTvMode(false));
    expect(result.current).toBe(false);
  });

  it("desliga, ao desmontar, o mesmo ouvinte de hashchange que ligou", async () => {
    fakeDevice(DESKTOP_UA);
    const useTvMode = await loadHook();
    const add = vi.spyOn(window, "addEventListener");
    const remove = vi.spyOn(window, "removeEventListener");
    const { unmount } = renderHook(() => useTvMode());
    const added = add.mock.calls.filter(([type]) => type === "hashchange");

    unmount();

    expect(added).toHaveLength(1);
    expect(remove).toHaveBeenCalledWith("hashchange", added[0][1]);
  });

  it("na hidratação começa desligado (como no servidor) e liga com #tv, sem erro do React", async () => {
    fakeDevice(DESKTOP_UA);
    const useTvMode = await loadHook();
    setHash("#tv", false);
    const consoleError = vi.spyOn(console, "error");
    const seen: boolean[] = [];

    const { result } = renderHook(
      () => {
        const onTv = useTvMode();
        seen.push(onTv);
        return onTv;
      },
      { hydrate: true },
    );

    expect(seen[0]).toBe(false);
    expect(result.current).toBe(true);
    expect(consoleError).not.toHaveBeenCalled();
  });
});
