// @vitest-environment jsdom
import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import VanishText from "./VanishText";

afterEach(cleanup);

/* As peças que entram e somem (cada uma com o seu --i). */
function units(container: HTMLElement) {
  return Array.from(container.querySelectorAll<HTMLElement>("[style*='--i']"));
}

describe("VanishText", () => {
  it("por padrão, cada letra é uma peça", () => {
    const { container } = render(<VanishText parts={["Mar calmo"]} />);

    expect(units(container)).toHaveLength("Marcalmo".length);
  });

  it("em palavras, cada palavra é uma peça (texto longo, menos peças para animar)", () => {
    const { container } = render(<VanishText split="words" parts={["Uma casa de frente para o mar."]} />);

    expect(units(container).map((unit) => unit.textContent)).toEqual(["Uma", "casa", "de", "frente", "para", "o", "mar."]);
    expect(units(container).map((unit) => unit.style.getPropertyValue("--i"))).toEqual(["0", "1", "2", "3", "4", "5", "6"]);
    expect((container.firstElementChild as HTMLElement).style.getPropertyValue("--n")).toBe("7");
  });

  it("nos dois modos, o leitor de tela recebe a frase inteira, uma vez só", () => {
    const { container } = render(<VanishText split="words" parts={["Uma casa ", { accent: "no mar" }]} />);
    const spoken = container.querySelectorAll("[data-vanish] > :not([aria-hidden])");

    expect(Array.from(spoken, (node) => node.textContent)).toEqual(["Uma casa no mar"]);
  });
});
