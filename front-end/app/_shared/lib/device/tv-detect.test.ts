import { describe, expect, it, vi } from "vitest";
import { keysOnly, TV_USER_AGENT_MARKERS, userAgentSaysTv } from "./tv-detect";

const DESKTOP_UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 " +
  "(KHTML, like Gecko) Chrome/131.0 Safari/537.36";

const LG_TV_UA =
  "Mozilla/5.0 (Web0S; Linux/SmartTV) AppleWebKit/537.36 " +
  "(KHTML, like Gecko) Chrome/79.0 Safari/537.36 WebAppManager";

const GALAXY_WATCH_UA =
  "Mozilla/5.0 (Linux; Tizen 5.5; SAMSUNG SM-R820) AppleWebKit/537.36 " +
  "(KHTML, like Gecko) SamsungBrowser/1.0 Chrome/69.0 Mobile Safari/537.36";

/*
 * Recria a função a partir do próprio texto, como o script do <head> faz.
 * Se ela dependesse de algo de fora do corpo, a cópia quebraria aqui.
 */
function rebuilt<T>(fn: T): T {
  return new Function(`return ${String(fn)}`)() as T;
}

describe("userAgentSaysTv", () => {
  it("reconhece a TV pelo user agent, sem ligar para maiúsculas", () => {
    expect(userAgentSaysTv(LG_TV_UA, TV_USER_AGENT_MARKERS)).toBe(true);
    expect(userAgentSaysTv("SONY BRAVIA 4K", TV_USER_AGENT_MARKERS)).toBe(true);
  });

  it("não trata computador, relógio nem a palavra after como TV", () => {
    expect(userAgentSaysTv(DESKTOP_UA, TV_USER_AGENT_MARKERS)).toBe(false);
    expect(userAgentSaysTv(GALAXY_WATCH_UA, TV_USER_AGENT_MARKERS)).toBe(false);
    expect(
      userAgentSaysTv(`${DESKTOP_UA} AfterBrowser/1.0`, TV_USER_AGENT_MARKERS),
    ).toBe(false);
  });
});

describe("keysOnly", () => {
  it.each([
    [0, true, true],
    [0, false, false],
    [1, true, false],
    [5, false, false],
  ])("toques %i, pointer: none %s → %s", (touches, pointerNone, expected) => {
    expect(keysOnly(touches, () => pointerNone)).toBe(expected);
  });

  it("nem pergunta o pointer: none se a tela aceita toque", () => {
    const pointerNone = vi.fn(() => true);

    expect(keysOnly(1, pointerNone)).toBe(false);
    expect(pointerNone).not.toHaveBeenCalled();
  });
});

describe("funções puras", () => {
  it("continuam funcionando recriadas pelo próprio texto", () => {
    const saysTv = rebuilt(userAgentSaysTv);
    const onlyKeys = rebuilt(keysOnly);

    expect(saysTv(LG_TV_UA, TV_USER_AGENT_MARKERS)).toBe(true);
    expect(saysTv(DESKTOP_UA, TV_USER_AGENT_MARKERS)).toBe(false);
    expect(onlyKeys(0, () => true)).toBe(true);
    expect(onlyKeys(1, () => true)).toBe(false);
  });
});
