// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import type { SuiteView } from "@/app/_shared/lib/data/suite-details";
import SuiteDetailsTabs from "./SuiteDetailsTabs";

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

const tab = (name: string) => screen.getByRole("tab", { name });
const selected = () => screen.getAllByRole("tab").filter((t) => t.getAttribute("aria-selected") === "true");

afterEach(cleanup);

describe("SuiteDetailsTabs", () => {
  it("três abas e a primeira começa ativa", () => {
    render(<SuiteDetailsTabs suite={cliff} />);
    const list = screen.getByRole("tablist", { name: "Detalhes da suíte" });
    const panel = screen.getByRole("tabpanel");

    expect(list.querySelectorAll('[role="tab"]')).toHaveLength(3);
    expect(selected()).toEqual([tab("A suíte")]);
    expect(tab("A suíte").tabIndex).toBe(0);
    expect(panel.getAttribute("aria-labelledby")).toBe(tab("A suíte").id);
    expect(panel.textContent).toMatch(/60 m²/);
  });

  it("tocar numa aba mostra o conteúdo dela", () => {
    render(<SuiteDetailsTabs suite={cliff} />);
    fireEvent.click(tab("O que tem"));

    expect(selected()).toEqual([tab("O que tem")]);
    expect(screen.getByRole("tabpanel").textContent).toMatch(/Piscina privativa/);
  });

  it("→ vai para a próxima aba, e da última volta à primeira", () => {
    render(<SuiteDetailsTabs suite={cliff} />);
    fireEvent.keyDown(tab("A suíte"), { key: "ArrowRight" });

    expect(selected()).toEqual([tab("O que tem")]);
    expect(document.activeElement).toBe(tab("O que tem"));

    fireEvent.keyDown(tab("O que tem"), { key: "ArrowRight" });
    fireEvent.keyDown(tab("Percurso"), { key: "ArrowRight" });
    expect(selected()).toEqual([tab("A suíte")]);
  });

  it("← na primeira vai para a última; Home e End vão às pontas", () => {
    render(<SuiteDetailsTabs suite={cliff} />);
    fireEvent.keyDown(tab("A suíte"), { key: "ArrowLeft" });
    expect(selected()).toEqual([tab("Percurso")]);

    fireEvent.keyDown(tab("Percurso"), { key: "Home" });
    expect(selected()).toEqual([tab("A suíte")]);

    fireEvent.keyDown(tab("A suíte"), { key: "End" });
    expect(selected()).toEqual([tab("Percurso")]);
    expect(document.activeElement).toBe(tab("Percurso"));
  });

  it("as abas fora da vez saem do Tab", () => {
    render(<SuiteDetailsTabs suite={cliff} />);

    expect(tab("O que tem").tabIndex).toBe(-1);
    expect(tab("Percurso").tabIndex).toBe(-1);
  });
});
