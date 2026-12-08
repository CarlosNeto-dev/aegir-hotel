// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { lessMotion, lightDelay, paced, successDelay } from "./form-feedback";

/* O sistema pede (ou não) menos movimento. */
function reducedMotion(on: boolean) {
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: on && query === "(prefers-reduced-motion: reduce)",
  }));
}

afterEach(() => {
  delete document.documentElement.dataset.speed;
});

describe("form-feedback", () => {
  it("sem matchMedia (como fora do navegador), conta como movimento normal", () => {
    vi.stubGlobal("matchMedia", undefined);

    expect(lessMotion()).toBe(false);
    expect(successDelay()).toBe(360 + 600);
  });

  it("segue o pedido de menos movimento do sistema", () => {
    reducedMotion(true);
    expect(lessMotion()).toBe(true);

    reducedMotion(false);
    expect(lessMotion()).toBe(false);
  });

  it("no ritmo normal, a luz espera 150 ms e o check fica 360 + 600 ms", () => {
    reducedMotion(false);

    expect(lightDelay()).toBe(150);
    expect(successDelay()).toBe(960);
  });

  it("com menos movimento, o check vira um esmaecer curto, mas a pausa fica", () => {
    reducedMotion(true);

    expect(successDelay()).toBe(150 + 600);
  });

  it("a Velocidade salva estica ou encolhe os tempos", () => {
    reducedMotion(false);

    document.documentElement.dataset.speed = "slow";
    expect(paced(1000)).toBe(1400);
    expect(lightDelay()).toBe(210);
    expect(successDelay()).toBe(504 + 840);

    document.documentElement.dataset.speed = "fast";
    expect(paced(1000)).toBe(650);
  });

  it("com menos movimento e a Velocidade lenta, só a pausa estica", () => {
    reducedMotion(true);
    document.documentElement.dataset.speed = "slow";

    expect(successDelay()).toBe(150 + 840);
  });

  it("uma Velocidade desconhecida vale o ritmo normal", () => {
    reducedMotion(false);
    document.documentElement.dataset.speed = "turbo";

    expect(successDelay()).toBe(960);
  });
});
