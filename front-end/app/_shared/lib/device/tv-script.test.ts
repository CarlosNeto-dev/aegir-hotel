// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { isTvDevice } from "./pointer-kind";
import { setTvMode } from "./tv-preview";
import { tvScript } from "./tv-script";

type Device = {
  userAgent?: string;
  maxTouchPoints?: number;
  media?: string[];
};

const DESKTOP_UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 " +
  "(KHTML, like Gecko) Chrome/131.0 Safari/537.36";

const LG_TV_UA =
  "Mozilla/5.0 (Web0S; Linux/SmartTV) AppleWebKit/537.36 " +
  "(KHTML, like Gecko) Chrome/79.0 Safari/537.36 WebAppManager";

/* Os eventos de endereço que o script escuta. */
const URL_EVENTS = ["hashchange", "popstate", "aegir:urlchange"];

/*
 * O history de verdade, guardado antes de qualquer teste: o script embrulha o
 * pushState e o replaceState, e o afterEach devolve os originais para os
 * embrulhos não se empilharem de um teste para o outro.
 */
const nativePushState = history.pushState;
const nativeReplaceState = history.replaceState;

const listeners: [string, EventListener][] = [];

/*
 * Monta um aparelho falso, igual ao do pointer-kind.test. O unstubGlobals do
 * vitest.config desfaz tudo depois de cada teste.
 */
function fakeDevice({
  userAgent = DESKTOP_UA,
  maxTouchPoints = 0,
  media = [],
}: Device): void {
  vi.stubGlobal("navigator", { userAgent, maxTouchPoints });
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: media.includes(query),
    media: query,
  }));
}

/* Simula um navegador antigo em que o matchMedia não funciona. */
function breakMatchMedia(): void {
  vi.stubGlobal("matchMedia", () => {
    throw new Error("sem matchMedia");
  });
}

/*
 * Roda o script como o <head> roda e guarda os ouvintes de endereço que ele
 * deixa, para o afterEach tirar. Sem isso, o ouvinte de um teste mexeria na
 * marca do teste seguinte.
 */
function runScript(): void {
  const add = vi.spyOn(window, "addEventListener");
  new Function(tvScript)();

  add.mock.calls.forEach(([type, listener]) => {
    if (URL_EVENTS.includes(type)) {
      listeners.push([type, listener as EventListener]);
    }
  });
  add.mockRestore();
}

/*
 * Troca o fim do endereço como a pessoa faria. O replaceState sozinho não
 * dispara o hashchange (o jsdom e o navegador só disparam numa navegação de
 * verdade), então o evento vai na mão.
 */
function goTo(hash: string): void {
  history.replaceState(null, "", hash || "/");
  window.dispatchEvent(new HashChangeEvent("hashchange"));
}

/* O <html> está com a marca da TV? É o que o CSS (on-tv) vai perguntar. */
function marked(): boolean {
  return document.documentElement.hasAttribute("data-tv");
}

afterEach(() => {
  listeners.splice(0).forEach(([type, listener]) => {
    window.removeEventListener(type, listener);
  });
  history.pushState = nativePushState;
  history.replaceState = nativeReplaceState;
  document.documentElement.removeAttribute("data-tv");
  document.documentElement.removeAttribute("data-tv-off");
  history.replaceState(null, "", "/");
});

describe("tvScript", () => {
  it("marca o <html> numa TV, pelo user agent", () => {
    fakeDevice({ userAgent: LG_TV_UA, maxTouchPoints: 1 });
    runScript();

    expect(marked()).toBe(true);
  });

  it("marca o <html> numa TV que só tem as setas", () => {
    fakeDevice({ maxTouchPoints: 0, media: ["(pointer: none)"] });
    runScript();

    expect(marked()).toBe(true);
  });

  it("não marca um computador, mesmo largo", () => {
    fakeDevice({ media: ["(pointer: fine)", "(min-width: 2560px)"] });
    runScript();

    expect(marked()).toBe(false);
  });

  it("liga e desliga a marca pelo #tv num computador", () => {
    fakeDevice({ media: ["(pointer: fine)"] });
    runScript();

    goTo("#tv");
    expect(marked()).toBe(true);

    goTo("");
    expect(marked()).toBe(false);
  });

  it("acompanha o replaceState e o pushState, sem hashchange", () => {
    fakeDevice({ media: ["(pointer: fine)"] });
    runScript();

    history.replaceState(null, "", "/#tv");
    expect(marked()).toBe(true);

    history.pushState(null, "", "/");
    expect(marked()).toBe(false);
  });

  it("o aviso do pushState sai depois, fora da troca (o React não aceita atualização dentro dela)", () => {
    vi.useFakeTimers();
    fakeDevice({ media: ["(pointer: fine)"] });
    runScript();
    const heard = vi.fn();
    window.addEventListener("aegir:urlchange", heard);

    history.pushState(null, "", "/#tv");

    expect(marked()).toBe(true);
    expect(heard).not.toHaveBeenCalled();
    vi.runAllTimers();
    expect(heard).toHaveBeenCalledTimes(1);

    window.removeEventListener("aegir:urlchange", heard);
    vi.useRealTimers();
  });

  it("acompanha o voltar e o avançar (popstate)", () => {
    fakeDevice({ media: ["(pointer: fine)"] });
    runScript();

    nativeReplaceState.call(history, null, "", "/#tv");
    window.dispatchEvent(new PopStateEvent("popstate"));

    expect(marked()).toBe(true);
  });

  it("continua avisando quando o Next embrulha o history por cima", () => {
    fakeDevice({ media: ["(pointer: fine)"] });
    runScript();
    const ours = history.replaceState;
    history.replaceState = function nextReplaceState(...args) {
      return ours.apply(history, args);
    };

    history.replaceState(null, "", "/#tv");

    expect(marked()).toBe(true);
  });

  it("só reescreve a marca quando ela muda", () => {
    fakeDevice({ media: ["(pointer: fine)"] });
    history.replaceState(null, "", "/#tv");
    runScript();
    const root = document.documentElement;
    const set = vi.spyOn(root, "setAttribute");
    const remove = vi.spyOn(root, "removeAttribute");

    history.replaceState(null, "", "/#tv");
    history.replaceState(null, "", "/#tv");

    expect(set).not.toHaveBeenCalled();
    expect(remove).not.toHaveBeenCalled();
  });

  it("numa TV de verdade, o replaceState sem #tv não tira a marca", () => {
    fakeDevice({ userAgent: LG_TV_UA, maxTouchPoints: 1 });
    runScript();

    history.replaceState(null, "", "/#abertura");

    expect(marked()).toBe(true);
  });

  it("mantém a marca numa TV de verdade quando o #tv sai", () => {
    fakeDevice({ userAgent: LG_TV_UA, maxTouchPoints: 1 });
    history.replaceState(null, "", "#tv");
    runScript();

    goTo("");
    expect(marked()).toBe(true);
  });

  it("numa TV de verdade, a chave Modo TV desligada tira a marca, e ligada a devolve", () => {
    fakeDevice({ userAgent: LG_TV_UA, maxTouchPoints: 1 });
    runScript();

    setTvMode(false);
    expect(marked()).toBe(false);

    setTvMode(true);
    expect(marked()).toBe(true);
  });

  it("num computador, a chave Modo TV liga e desliga a marca pelo #tv", () => {
    fakeDevice({});
    runScript();

    setTvMode(true);
    expect(location.hash).toBe("#tv");
    expect(marked()).toBe(true);

    setTvMode(false);
    expect(location.hash).toBe("");
    expect(marked()).toBe(false);
  });

  it("se o matchMedia falhar, não quebra e o #tv continua valendo", () => {
    fakeDevice({});
    breakMatchMedia();

    expect(() => runScript()).not.toThrow();
    expect(marked()).toBe(false);

    goTo("#tv");
    expect(marked()).toBe(true);
  });

  it.each(["?.", "??", "=>", "const ", "let ", "`", ".includes("])(
    "não usa %s, que TVs velhas não entendem",
    (modern) => {
      expect(tvScript).not.toContain(modern);
    },
  );
});

describe("tvScript e isTvDevice", () => {
  it.each<[string, Device]>([
    ["TV pelo user agent", { userAgent: LG_TV_UA, maxTouchPoints: 1 }],
    ["TV só com setas", { maxTouchPoints: 0, media: ["(pointer: none)"] }],
    ["computador", { media: ["(pointer: fine)"] }],
    ["celular", { maxTouchPoints: 5, media: ["(pointer: coarse)"] }],
  ])("dão a mesma resposta: %s", (_name, device) => {
    fakeDevice(device);
    runScript();

    expect(marked()).toBe(isTvDevice());
  });

  it("reconhecem a TV velha sem matchMedia pelo user agent", () => {
    fakeDevice({ userAgent: LG_TV_UA, maxTouchPoints: 0 });
    breakMatchMedia();
    runScript();

    expect(marked()).toBe(true);
    expect(isTvDevice()).toBe(true);
  });
});
