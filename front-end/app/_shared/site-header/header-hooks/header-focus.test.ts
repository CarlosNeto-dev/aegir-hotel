// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { hasVisibleFocus } from "./header-focus";

function setup() {
  const header = document.createElement("header");
  const inside = document.createElement("button");
  header.append(inside);
  const outside = document.createElement("button");
  document.body.append(header, outside);
  return { header, inside, outside };
}

afterEach(() => {
  document.body.innerHTML = "";
});

describe("hasVisibleFocus", () => {
  it("sem header, não há foco", () => {
    expect(hasVisibleFocus(null)).toBe(false);
  });

  it("com o foco fora do header, responde sem consultar seletor nenhum", () => {
    const { header, outside } = setup();
    outside.focus();
    const query = vi.spyOn(header, "querySelector");
    const matches = vi.spyOn(Element.prototype, "matches");

    expect(hasVisibleFocus(header)).toBe(false);
    expect(query).not.toHaveBeenCalled();
    expect(matches).not.toHaveBeenCalled();
  });

  it("com o foco de teclado visível num botão do header, o header não some", () => {
    const { header, inside } = setup();
    inside.focus();
    vi.spyOn(inside, "matches").mockImplementation((selector) => selector === ":focus-visible");

    expect(hasVisibleFocus(header)).toBe(true);
  });

  it("com o foco de clique (não visível) dentro do header, ele pode sumir", () => {
    const { header, inside } = setup();
    inside.focus();
    vi.spyOn(inside, "matches").mockReturnValue(false);

    expect(hasVisibleFocus(header)).toBe(false);
  });

  it("num navegador sem :focus-visible, qualquer foco dentro do header vale", () => {
    const { header, inside } = setup();
    inside.focus();
    vi.spyOn(inside, "matches").mockImplementation(() => {
      throw new SyntaxError("seletor desconhecido");
    });

    expect(hasVisibleFocus(header)).toBe(true);
  });
});
