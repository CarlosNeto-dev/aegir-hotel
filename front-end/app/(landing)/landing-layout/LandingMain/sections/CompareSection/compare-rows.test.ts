import { describe, expect, it } from "vitest";
import { detailsFor } from "@/app/_shared/lib/data/suite-details";
import { compareRows, NO, YES, type ComparedType } from "./compare-rows";

const AMENITY: Record<string, string> = {
  wifi: "Wi-Fi",
  banheira: "Banheira",
  varanda: "Varanda",
  sala: "Sala de estar",
};

function makeType(code: string, amenities: string[], capacity = 2): ComparedType {
  return {
    id: code,
    code,
    name: code,
    description: "",
    capacity,
    nightlyRate: 1000,
    photoUrl: `/photos/${code}.webp`,
    amenities: amenities.map((amenity) => ({ code: amenity, name: AMENITY[amenity] })),
    details: detailsFor(code),
  };
}

describe("compareRows", () => {
  const types = [
    makeType("a", ["wifi", "varanda"]),
    makeType("b", ["wifi", "banheira"]),
    makeType("c", ["banheira", "wifi", "sala"]),
  ];

  it("sem detalhes, começa por hóspedes e o que todos têm", () => {
    const [guests, shared] = compareRows(types);

    expect(guests).toEqual({ label: "Hóspedes", kind: "text", values: ["Até 2", "Até 2", "Até 2"] });
    expect(shared).toMatchObject({ label: "Em todas", kind: "shared", values: ["Wi-Fi", "Wi-Fi", "Wi-Fi"] });
  });

  it("dá uma linha a cada amenidade restante, em ordem de nome", () => {
    const rest = compareRows(types).slice(2);

    expect(rest.map(({ label }) => label)).toEqual(["Banheira", "Sala de estar", "Varanda"]);
    expect(rest[0].values).toEqual([NO, YES, YES]);
    expect(rest.every(({ kind }) => kind === "check")).toBe(true);
  });

  it("não traz a diária: ela fica no pé do cartão", () => {
    expect(compareRows(types).map(({ label }) => label)).not.toContain("Diária");
  });

  it("funciona com qualquer número de tipos", () => {
    expect(compareRows([types[0]])).toHaveLength(2);
    expect(compareRows([...types, makeType("d", [])])[1].values).toEqual([NO, NO, NO, NO]);
    expect(compareRows([])).toHaveLength(2);
  });

  it("com detalhes, ganha área, cama, piscina e lá fora, na ordem do cartão", () => {
    const milos = [makeType("suite-falesia", ["wifi"]), makeType("villa-enseada", ["wifi"], 3)];
    const labels = compareRows(milos).map(({ label }) => label);

    expect(labels).toEqual(["Área", "Hóspedes", "Cama", "Piscina", "Lá fora", "Em todas"]);
  });

  it("tira os valores dos detalhes de cada código, e a capacidade da API", () => {
    const [area, guests, , pool] = compareRows([makeType("suite-falesia", [], 2), makeType("villa-enseada", [], 3)]);

    expect(area.values).toEqual(["60 m² + terraço de 25 m²", "160 m² + deck de 80 m²"]);
    expect(guests.values).toEqual(["Até 2", "Até 3"]);
    expect(pool.values[0]).toBe("Sem piscina privativa");
  });

  it("mostra — para o tipo sem detalhes quando outro tem a linha", () => {
    const [area] = compareRows([makeType("suite-falesia", []), makeType("duna", [])]);

    expect(area.label).toBe("Área");
    expect(area.values).toEqual(["60 m² + terraço de 25 m²", NO]);
  });
});
