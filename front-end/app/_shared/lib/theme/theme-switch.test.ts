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
  vi.stubGlobal("matchMedia", vi.fn(() => ({ matches: false }) as MediaQueryList));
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

const SAMSUNG_INTERNET =
  "Mozilla/5.0 (Linux; Android 14; SM-S918B) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/27.0 Chrome/125.0.0.0 Mobile Safari/537.36";

afterEach(() => {
  settleTheme();
  vi.restoreAllMocks();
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

describe("o círculo", () => {
  it("nasce do canto inferior direito, em porcentagem, sem medir o controle", async () => {
    document.querySelector("main")!.removeAttribute("data-theme-cascade");
    const animate = vi.fn((_keyframes: PropertyIndexedKeyframes) => ({}) as Animation);
    document.documentElement.animate = animate as unknown as typeof document.documentElement.animate;

    switchTheme("dark", document.getElementById("toggle"));
    await Promise.resolve();

    expect(animate).toHaveBeenCalledTimes(1);
    expect(animate.mock.calls[0][0]).toEqual({
      clipPath: ["circle(0% at 100% 100%)", "circle(142% at 100% 100%)"],
    });
  });
});

describe("switchTheme no Samsung Internet", () => {
  beforeEach(() => {
    vi.spyOn(navigator, "userAgent", "get").mockReturnValue(SAMSUNG_INTERNET);
  });

  it("troca a cor na hora, sem o círculo (lá ele desenha a tela deslocada)", () => {
    document.querySelector("main")!.removeAttribute("data-theme-cascade");

    expect(switchTheme("dark", document.getElementById("toggle"))).toBe(true);
    expect(startViewTransition).not.toHaveBeenCalled();
    expect(document.documentElement.dataset.theme).toBe("dark");
    expect(isThemeBusy()).toBe(false);
  });

  it("numa página de cascata, também troca na hora, sem a cascata", () => {
    switchTheme("dark", document.getElementById("toggle"));

    expect(document.documentElement.dataset.theme).toBe("dark");
    expect(document.documentElement.hasAttribute("data-theme-cascade-run")).toBe(false);
    expect(document.querySelectorAll("[data-theme-sheen]")).toHaveLength(0);
  });
});

describe("switchTheme na TV", () => {
  beforeEach(() => {
    document.documentElement.setAttribute("data-tv", "");
  });

  afterEach(() => {
    document.documentElement.removeAttribute("data-tv");
  });

  it("a landing da TV também ganha o círculo", () => {
    document.querySelector("main")!.removeAttribute("data-theme-cascade");
    switchTheme("dark", document.getElementById("toggle"));

    expect(startViewTransition).toHaveBeenCalledTimes(1);
  });

  it("a página da suíte na TV também ganha a cascata", () => {
    switchTheme("dark", document.getElementById("toggle"));

    expect(document.documentElement.hasAttribute("data-theme-cascade-run")).toBe(true);
  });
});

describe("switchTheme sem View Transitions", () => {
  it("troca a cor na hora, sem esmaecer a página inteira", () => {
    document.querySelector("main")!.removeAttribute("data-theme-cascade");
    // @ts-expect-error: um navegador sem View Transitions.
    delete document.startViewTransition;
    switchTheme("dark", document.getElementById("toggle"));

    expect(document.documentElement.dataset.theme).toBe("dark");
    expect(document.documentElement.hasAttribute("data-theme-fade")).toBe(false);
    expect(document.querySelector("[data-theme-veil]")).toBeNull();
    expect(isThemeBusy()).toBe(false);
  });
});
