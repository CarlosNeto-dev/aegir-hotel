// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import type { SuiteView } from "@/app/_shared/lib/data/suite-details";
import SuiteDrawers from "./SuiteDrawers";

const cliff = {
  id: "1",
  code: "suite-falesia",
  name: "Suíte Falésia",
  description: "",
  capacity: 2,
  nightlyRate: 8700,
  photoUrl: "/photos/cliff.webp",
  amenities: [{ name: "Piscina privativa" }, { name: "Café da manhã" }],
  details: { facts: [["Área", "60 m²"], ["Cama", "King"]], features: [], sequence: [], tech: [] },
  photos: [],
} as unknown as SuiteView;

const button = (name: RegExp) => screen.getByRole("button", { name });

afterEach(cleanup);

describe("SuiteDrawers", () => {
  it("três gavetas fechadas, com a dica de cada uma", () => {
    render(<SuiteDrawers suite={cliff} />);

    expect(button(/A suíte/).textContent).toMatch(/60 m² · Até 2/);
    expect(button(/O que a suíte tem/).textContent).toMatch(/2 itens/);
    expect(button(/Percurso e regras/)).toBeTruthy();
    for (const name of [/A suíte/, /O que a suíte tem/, /Percurso e regras/]) {
      expect(button(name).getAttribute("aria-expanded")).toBe("false");
    }
  });

  it("o botão aponta para o corpo que ele abre", () => {
    render(<SuiteDrawers suite={cliff} />);
    const id = button(/A suíte/).getAttribute("aria-controls");

    expect(id && document.getElementById(id)).toBeTruthy();
  });

  it("abrir uma fecha a outra", () => {
    render(<SuiteDrawers suite={cliff} />);

    fireEvent.click(button(/A suíte/));
    expect(button(/A suíte/).getAttribute("aria-expanded")).toBe("true");
    expect(screen.getByText("King")).toBeTruthy();

    fireEvent.click(button(/O que a suíte tem/));
    expect(button(/A suíte/).getAttribute("aria-expanded")).toBe("false");
    expect(button(/O que a suíte tem/).getAttribute("aria-expanded")).toBe("true");
  });

  it("Esc fecha e devolve o foco ao botão", () => {
    render(<SuiteDrawers suite={cliff} />);
    fireEvent.click(button(/Percurso e regras/));

    fireEvent.keyDown(document, { key: "Escape" });
    expect(button(/Percurso e regras/).getAttribute("aria-expanded")).toBe("false");
    expect(document.activeElement).toBe(button(/Percurso e regras/));
  });

  it("o Voltar do controle (Samsung 10009) também fecha e devolve o foco", () => {
    render(<SuiteDrawers suite={cliff} />);
    fireEvent.click(button(/Percurso e regras/));

    fireEvent.keyDown(document, { key: "Unidentified", keyCode: 10009 });
    expect(button(/Percurso e regras/).getAttribute("aria-expanded")).toBe("false");
    expect(document.activeElement).toBe(button(/Percurso e regras/));
  });

  it("um toque fora (na foto) fecha", () => {
    render(<SuiteDrawers suite={cliff} />);
    fireEvent.click(button(/A suíte/));

    fireEvent.pointerDown(document.body);
    expect(button(/A suíte/).getAttribute("aria-expanded")).toBe("false");
  });

  it("o corpo fechado não entra no Tab", () => {
    render(<SuiteDrawers suite={cliff} />);
    const body = document.getElementById(button(/A suíte/).getAttribute("aria-controls") ?? "");

    expect(body?.hasAttribute("inert")).toBe(true);
  });
});
