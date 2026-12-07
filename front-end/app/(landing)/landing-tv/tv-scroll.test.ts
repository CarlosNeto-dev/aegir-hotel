// @vitest-environment jsdom
import { describe, expect, it, vi } from "vitest";
import { scrollBox, scrollEdges, scrollPage, watchScrollEdges } from "./tv-scroll";

/* O jsdom não mede nada: a caixa recebe as alturas à mão. */
function box(scrollHeight: number, clientHeight: number, scrollTop = 0): HTMLElement {
  const element = document.createElement("div");
  Object.defineProperty(element, "scrollHeight", { value: scrollHeight });
  Object.defineProperty(element, "clientHeight", { value: clientHeight });
  element.scrollTop = scrollTop;
  return element;
}

describe("scrollBox", () => {
  it("com texto escondido embaixo, o ▼ desce 70% da altura visível", () => {
    const element = box(1000, 400);

    expect(scrollBox(element, 1)).toBe(true);
    expect(element.scrollTop).toBe(280);
  });

  it("não passa do fim nem do começo", () => {
    const end = box(1000, 400, 500);
    const start = box(1000, 400, 100);

    expect(scrollBox(end, 1)).toBe(true);
    expect(end.scrollTop).toBe(600);
    expect(scrollBox(start, -1)).toBe(true);
    expect(start.scrollTop).toBe(0);
  });

  it("quando tudo cabe, ou já está no fim, não rola e devolve false", () => {
    expect(scrollBox(box(400, 400), 1)).toBe(false);
    expect(scrollBox(box(1000, 400, 600), 1)).toBe(false);
    expect(scrollBox(box(1000, 400, 0), -1)).toBe(false);
    expect(scrollBox(null, 1)).toBe(false);
  });
});

describe("scrollPage", () => {
  it("com duas caixas (texto e números), o ▼ desce a primeira até o fim e só então a segunda", () => {
    const text = box(1000, 400, 600);
    const facts = box(500, 200);

    expect(scrollPage([text, facts], 1)).toBe(true);
    expect(text.scrollTop).toBe(600);
    expect(facts.scrollTop).toBe(140);
  });

  it("o ▲ desfaz na ordem contrária: primeiro os números, depois o texto", () => {
    const text = box(1000, 400, 600);
    const facts = box(500, 200, 140);

    expect(scrollPage([text, facts], -1)).toBe(true);
    expect(facts.scrollTop).toBe(0);
    expect(text.scrollTop).toBe(600);
  });

  it("sem caixa que role, devolve false", () => {
    expect(scrollPage([box(400, 400), box(200, 200)], 1)).toBe(false);
    expect(scrollPage([], -1)).toBe(false);
  });
});

describe("watchScrollEdges", () => {
  it("marca a caixa com o que está escondido, e remarca a cada rolagem", () => {
    const disconnect = vi.fn();
    vi.stubGlobal(
      "ResizeObserver",
      class {
        observe() {}
        disconnect = disconnect;
      },
    );
    const element = box(1000, 400);

    const stop = watchScrollEdges(element);
    expect(element.hasAttribute("data-more-below")).toBe(true);
    expect(element.hasAttribute("data-more-above")).toBe(false);

    element.scrollTop = 600;
    element.dispatchEvent(new Event("scroll"));
    expect(element.hasAttribute("data-more-below")).toBe(false);
    expect(element.hasAttribute("data-more-above")).toBe(true);

    stop?.();
    expect(disconnect).toHaveBeenCalled();
  });
});

describe("scrollEdges", () => {
  it("diz se há texto escondido acima e abaixo", () => {
    expect(scrollEdges(box(400, 400))).toEqual({ above: false, below: false });
    expect(scrollEdges(box(1000, 400))).toEqual({ above: false, below: true });
    expect(scrollEdges(box(1000, 400, 300))).toEqual({ above: true, below: true });
    expect(scrollEdges(box(1000, 400, 600))).toEqual({ above: true, below: false });
  });
});
