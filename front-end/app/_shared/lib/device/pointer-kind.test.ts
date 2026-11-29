// @vitest-environment jsdom
import { describe, expect, it, vi } from "vitest";
import { isTvDevice } from "./pointer-kind";

type Device = {
  userAgent?: string;
  maxTouchPoints?: number;
  media?: string[];
};

const DESKTOP_UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 " +
  "(KHTML, like Gecko) Chrome/131.0 Safari/537.36";

const IPHONE_UA =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) " +
  "AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148";

const GALAXY_WATCH_UA =
  "Mozilla/5.0 (Linux; Tizen 5.5; SAMSUNG SM-R820) AppleWebKit/537.36 " +
  "(KHTML, like Gecko) SamsungBrowser/1.0 Chrome/69.0 Mobile Safari/537.36";

const LG_TV_UA =
  "Mozilla/5.0 (Web0S; Linux/SmartTV) AppleWebKit/537.36 " +
  "(KHTML, like Gecko) Chrome/79.0 Safari/537.36 WebAppManager";

const TV_USER_AGENTS: [string, string][] = [
  ["LG (webOS)", LG_TV_UA],
  [
    "Samsung (SMART-TV)",
    "Mozilla/5.0 (SMART-TV; LINUX; Tizen 6.0) AppleWebKit/537.36 " +
      "(KHTML, like Gecko) 76.0 TV Safari/537.36",
  ],
  [
    "Sony (Bravia)",
    "Mozilla/5.0 (Linux; Android 9; BRAVIA 4K GB) AppleWebKit/537.36 " +
      "(KHTML, like Gecko) Chrome/80.0 Safari/537.36",
  ],
  [
    "HbbTV",
    "Mozilla/5.0 (Linux armv7l) AppleWebKit/537.36 (KHTML, like Gecko) " +
      "HbbTV/1.5.1 (+DRM; Vestel; MB130; 3.0; ;)",
  ],
  [
    "Android TV",
    "Mozilla/5.0 (Linux; Android 10; Android TV) AppleWebKit/537.36 " +
      "(KHTML, like Gecko) Chrome/88.0 Safari/537.36",
  ],
  [
    "Fire TV (AFTMM)",
    "Mozilla/5.0 (Linux; Android 9; AFTMM Build/PS7233) AppleWebKit/537.36 " +
      "(KHTML, like Gecko) Chrome/91.0 Safari/537.36",
  ],
  [
    "Chromecast (CrKey)",
    "Mozilla/5.0 (X11; Linux armv7l) AppleWebKit/537.36 " +
      "(KHTML, like Gecko) Chrome/83.0 Safari/537.36 CrKey/1.49",
  ],
];

/*
 * Monta um aparelho falso: o user agent, os pontos de toque e as media
 * queries que dão "matches". O unstubGlobals do vitest.config desfaz tudo
 * depois de cada teste.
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
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
  }));
}


describe("isTvDevice", () => {
  it.each(TV_USER_AGENTS)(
    "reconhece a TV %s pelo user agent",
    (_name, userAgent) => {
      fakeDevice({ userAgent, maxTouchPoints: 1 });

      expect(isTvDevice()).toBe(true);
    },
  );

  it("não confunde o relógio Galaxy Watch (Tizen) com uma TV", () => {
    fakeDevice({ userAgent: GALAXY_WATCH_UA, maxTouchPoints: 1 });

    expect(isTvDevice()).toBe(false);
  });

  it('não confunde a palavra "after" com o código do Fire TV', () => {
    const userAgent = `${DESKTOP_UA} AfterBrowser/1.0`;
    fakeDevice({ userAgent, maxTouchPoints: 1 });

    expect(isTvDevice()).toBe(false);
  });

  it("não trata computador nem celular como TV", () => {
    fakeDevice({ userAgent: DESKTOP_UA, media: ["(pointer: fine)"] });
    expect(isTvDevice()).toBe(false);

    fakeDevice({ userAgent: IPHONE_UA, maxTouchPoints: 5 });
    expect(isTvDevice()).toBe(false);
  });

  it("reconhece a TV que só tem as setas (sem toque, pointer: none)", () => {
    fakeDevice({ maxTouchPoints: 0, media: ["(pointer: none)"] });

    expect(isTvDevice()).toBe(true);
  });

  it("não usa a pista das setas se a tela aceita toque", () => {
    fakeDevice({ maxTouchPoints: 1, media: ["(pointer: none)"] });

    expect(isTvDevice()).toBe(false);
  });
});
