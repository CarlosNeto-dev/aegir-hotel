// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import type { SuiteView } from "@/app/_shared/lib/data/suite-details";
import { suiteSections } from "./suite-sections";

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

describe("suiteSections", () => {
  it("três seções na ordem da tela, com o rótulo curto das abas", () => {
    const sections = suiteSections(cliff);

    expect(sections.map((section) => section.id)).toEqual(["facts", "amenities", "rules"]);
    expect(sections.map((section) => section.title)).toEqual(["A suíte", "O que a suíte tem", "Percurso e regras"]);
    expect(sections.map((section) => section.tabLabel)).toEqual(["A suíte", "O que tem", "Percurso"]);
  });

  it("a dica de 'O que a suíte tem' conta os itens, e a de 'A suíte' traz área e hóspedes", () => {
    const [facts, amenities, rules] = suiteSections(cliff);

    expect(facts.hint).toBe("60 m² · Até 2");
    expect(amenities.hint).toBe("2 itens");
    expect(rules.hint).toBeNull();
  });
});
