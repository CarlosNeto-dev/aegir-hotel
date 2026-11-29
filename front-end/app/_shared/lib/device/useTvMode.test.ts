// @vitest-environment jsdom
import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useTvMode } from "./useTvMode";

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
  window.history.replaceState(null, "", "/");
});

describe("useTvMode", () => {
  it("fica desligado num computador sem #tv", () => {
    fakeDevice(DESKTOP_UA);

    expect(renderHook(() => useTvMode()).result.current).toBe(false);
  });

  it("liga com #tv no endereço desde o começo", () => {
    fakeDevice(DESKTOP_UA);
    setHash("#tv", false);

    expect(renderHook(() => useTvMode()).result.current).toBe(true);
  });

  it("acompanha o #tv que entra e sai depois de montar", () => {
    fakeDevice(DESKTOP_UA);
    const { result } = renderHook(() => useTvMode());

    setHash("#tv", true);
    expect(result.current).toBe(true);

    setHash("#suites", true);
    expect(result.current).toBe(false);
  });

  it("liga numa TV de verdade, mesmo sem #tv", () => {
    fakeDevice(LG_TV_UA);

    expect(renderHook(() => useTvMode()).result.current).toBe(true);
  });

  it("desliga, ao desmontar, o mesmo ouvinte de hashchange que ligou", () => {
    fakeDevice(DESKTOP_UA);
    const add = vi.spyOn(window, "addEventListener");
    const remove = vi.spyOn(window, "removeEventListener");
    const { unmount } = renderHook(() => useTvMode());
    const added = add.mock.calls.filter(([type]) => type === "hashchange");

    unmount();

    expect(added).toHaveLength(1);
    expect(remove).toHaveBeenCalledWith("hashchange", added[0][1]);
  });
});
