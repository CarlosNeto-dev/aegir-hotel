// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import FactList from "./FactList";

const FACTS = [
  ["Área", "70 m²"],
  ["Cama", "king"],
] as const;

afterEach(cleanup);

describe("FactList", () => {
  it("lista rótulo e valor como texto comum", () => {
    const { container } = render(<FactList facts={FACTS} />);

    expect(screen.getByText("Área").tagName).toBe("DT");
    expect(screen.getByText("70 m²").tagName).toBe("DD");
    expect(container.querySelectorAll("[style*='--i']")).toHaveLength(0);
  });

  it("com vanish, rótulo e valor vêm letra por letra, mas a frase continua inteira para o leitor de tela", () => {
    const { container } = render(<FactList facts={FACTS} vanish />);

    const term = container.querySelector("dt");
    expect(term?.querySelectorAll("[aria-hidden='true'] [style*='--i']")).toHaveLength("Área".length);
    const spoken = container.querySelectorAll("dd [data-vanish] > :not([aria-hidden])");
    expect(Array.from(spoken, (node) => node.textContent)).toEqual(["70 m²", "king"]);
  });
});
