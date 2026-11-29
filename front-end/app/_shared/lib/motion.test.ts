// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { prefersLessMotion, savedPace, scrollPace } from "./motion";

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

afterEach(() => {
  const root = document.documentElement;
  root.removeAttribute("data-reduce-motion");
  delete root.dataset.speed;
});

describe("prefersLessMotion", () => {
  it("vale quando os Ajustes ligam o reduzir movimento", () => {
    fakeSystemMotion(false);
    document.documentElement.setAttribute("data-reduce-motion", "");

    expect(prefersLessMotion()).toBe(true);
  });

  it("vale quando o sistema pede menos movimento", () => {
    fakeSystemMotion(true);

    expect(prefersLessMotion()).toBe(true);
  });

  it("não vale sem nenhum dos dois", () => {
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
