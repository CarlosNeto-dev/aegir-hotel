import { describe, expect, it } from "vitest";
import { fitText, type FitLevel } from "./fit-text";

/*
 * Uma caixa falsa: a altura do conteúdo depende do nível escrito em
 * box.dataset.fit, como no navegador. Não precisa de DOM nem de layout.
 */
function fakeBox(heights: Record<FitLevel, number>) {
  const box = { dataset: {} as DOMStringMap } as HTMLElement;
  const content = {
    get offsetHeight() {
      return heights[box.dataset.fit as FitLevel];
    },
  } as HTMLElement;
  return { box, content };
}

const HEIGHTS: Record<FitLevel, number> = {
  long: 400,
  short: 300,
  tight: 200,
  tiny: 100,
};

describe("fitText", () => {
  it("fica no texto completo quando ele cabe", () => {
    const { box, content } = fakeBox(HEIGHTS);

    expect(fitText(box, content, 500)).toBe("long");
    expect(box.dataset.fit).toBe("long");
  });

  it("encurta até o primeiro nível que cabe", () => {
    const { box, content } = fakeBox(HEIGHTS);

    expect(fitText(box, content, 250)).toBe("tight");
    expect(box.dataset.fit).toBe("tight");
  });

  it('chega ao "tiny" quando nada cabe e não há mínimo pedido', () => {
    const { box, content } = fakeBox(HEIGHTS);

    expect(fitText(box, content, 50)).toBe("tiny");
    expect(box.dataset.fit).toBe("tiny");
  });

  it("para no nível mínimo pedido, mesmo sem caber", () => {
    const { box, content } = fakeBox(HEIGHTS);

    expect(fitText(box, content, 50, "short")).toBe("short");
    expect(box.dataset.fit).toBe("short");
  });
});
