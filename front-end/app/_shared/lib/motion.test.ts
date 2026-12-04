// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { prefersLessMotion, savedPace, sceneRun, scrollPace } from "./motion";

/*
 * Simula a preferência "reduzir movimento" do sistema. O unstubGlobals do
 * vitest.config desfaz o stub depois de cada teste.
 */
function fakeSystemMotion(reduce: boolean): void {
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: reduce && query === "(prefers-reduced-motion: reduce)",
    media: query,
  }));
}

/* Fixa o tamanho da janela; o jsdom não deixa trocar pelo stub de globais. */
function screenOf(width: number, height: number): void {
  Object.defineProperty(window, "innerWidth", { value: width, configurable: true });
  Object.defineProperty(window, "innerHeight", { value: height, configurable: true });
}

afterEach(() => {
  delete document.documentElement.dataset.speed;
});

describe("prefersLessMotion", () => {
  it("vale quando o sistema pede menos movimento", () => {
    fakeSystemMotion(true);

    expect(prefersLessMotion()).toBe(true);
  });

  it("não vale quando o sistema não pede", () => {
    fakeSystemMotion(false);

    expect(prefersLessMotion()).toBe(false);
  });
});

describe("scrollPace", () => {
  it("traduz cada velocidade dos Ajustes num fator", () => {
    expect(scrollPace("slow")).toBe(1.4);
    expect(scrollPace("normal")).toBe(1);
    expect(scrollPace("fast")).toBe(0.65);
  });
});

describe("savedPace", () => {
  it("usa o padrão quando o <html> não tem velocidade", () => {
    expect(savedPace(1)).toBe(1);
  });

  it("lê a velocidade salva no <html>", () => {
    document.documentElement.dataset.speed = "fast";

    expect(savedPace(1)).toBe(0.65);
  });

  it("usa o padrão quando a velocidade salva não existe", () => {
    document.documentElement.dataset.speed = "turbo";

    expect(savedPace(1)).toBe(1);
  });
});

describe("sceneRun", () => {
  it("pede 1,8 tela por passo na velocidade Normal", () => {
    screenOf(1440, 1000);

    expect(sceneRun(5)).toBe(9000);
  });

  it("segue a velocidade salva nos Ajustes", () => {
    screenOf(1440, 1000);
    document.documentElement.dataset.speed = "slow";
    expect(sceneRun(5)).toBe(12600);

    document.documentElement.dataset.speed = "fast";
    expect(sceneRun(5)).toBe(5850);
  });

  it("encolhe o passo no celular", () => {
    screenOf(390, 800);

    expect(sceneRun(5)).toBe(5760);
  });
});
