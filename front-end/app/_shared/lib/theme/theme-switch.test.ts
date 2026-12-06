// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { isThemeBusy, settleTheme, switchTheme } from "./theme-switch";

function place(id: string, left: number, top: number, size = 20): HTMLElement {
  const node = document.getElementById(id)!;
  node.getBoundingClientRect = () =>
    ({ left, top, width: size, height: size, right: left + size, bottom: top + size, x: left, y: top }) as DOMRect;
  return node;
}

function delay(id: string): string {
  return document.getElementById(id)!.style.getPropertyValue("--cascade-delay");
}

let startViewTransition: ReturnType<typeof vi.fn>;

beforeEach(() => {
  vi.useFakeTimers();
  window.matchMedia = vi.fn(() => ({ matches: false }) as MediaQueryList);
  startViewTransition = vi.fn(() => ({
    ready: Promise.resolve(),
    finished: Promise.resolve(),
    updateCallbackDone: Promise.resolve(),
    skipTransition: () => {},
  }));
  document.startViewTransition = startViewTransition as unknown as typeof document.startViewTransition;
  document.documentElement.dataset.theme = "light";
  document.body.innerHTML = `
    <main data-theme-cascade>
      <button id="toggle" data-theme-control></button>
      <div id="near" data-theme-piece></div>
      <div id="far" data-theme-piece></div>
    </main>`;
  place("toggle", 1000, 1000, 10);
  place("near", 990, 960);
  place("far", 0, 0);
});

afterEach(() => {
  settleTheme();
  vi.useRealTimers();
  document.body.innerHTML = "";
});

describe("switchTheme numa página de cascata", () => {
  it("troca o tema na hora, sem o círculo", () => {
    expect(switchTheme("dark", document.getElementById("toggle"))).toBe(true);

    expect(document.documentElement.dataset.theme).toBe("dark");
    expect(startViewTransition).not.toHaveBeenCalled();
    expect(document.documentElement.hasAttribute("data-theme-cascade-run")).toBe(true);
  });

  it("cada peça espera conforme a distância até o botão", () => {
    switchTheme("dark", document.getElementById("toggle"));

    expect(parseInt(delay("near"))).toBeLessThan(parseInt(delay("far")));
    expect(delay("far")).toBe("480ms");
  });

  it("põe uma faixa de luz em cada peça e tira tudo no fim", () => {
    switchTheme("dark", document.getElementById("toggle"));
    expect(document.querySelectorAll("#near > [data-theme-sheen], #far > [data-theme-sheen]")).toHaveLength(2);

    vi.advanceTimersByTime(1500);

    expect(document.querySelectorAll("[data-theme-sheen]")).toHaveLength(0);
    expect(document.documentElement.hasAttribute("data-theme-cascade-run")).toBe(false);
    expect(delay("far")).toBe("");
    expect(isThemeBusy()).toBe(false);
  });

  it("fica travada enquanto a cascata roda", () => {
    switchTheme("dark", document.getElementById("toggle"));

    expect(isThemeBusy()).toBe(true);
    expect(switchTheme("light", document.getElementById("toggle"))).toBe(false);
  });

  it("settleTheme termina a cascata na hora", () => {
    switchTheme("dark", document.getElementById("toggle"));
    settleTheme();

    expect(document.querySelectorAll("[data-theme-sheen]")).toHaveLength(0);
    expect(isThemeBusy()).toBe(false);
  });

  it("fora de uma página de cascata, segue o círculo", () => {
    document.querySelector("main")!.removeAttribute("data-theme-cascade");
    switchTheme("dark", document.getElementById("toggle"));

    expect(startViewTransition).toHaveBeenCalledTimes(1);
    expect(document.querySelectorAll("[data-theme-sheen]")).toHaveLength(0);
  });
});
