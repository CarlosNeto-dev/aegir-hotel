import { describe, expect, it } from "vitest";
import { detailsFor } from "@/app/_shared/lib/data/suite-details";
import { compareRows, EXTRAS, NO, type ComparedType } from "./compare-rows";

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

  it("sem detalhes, começa por hóspedes e termina no que só alguns têm", () => {
    const [guests, extras] = compareRows(types);

    expect(guests).toEqual({ label: "Hóspedes", values: ["Até 2", "Até 2", "Até 2"] });
    expect(extras.label).toBe(EXTRAS);
  });

  it("junta numa linha só as amenidades que nem todos têm, em ordem de nome", () => {
    const [, extras] = compareRows(types);

    expect(extras.values).toEqual(["Varanda", "Banheira", "Banheira, Sala de estar"]);
  });

  it("deixa de fora o que todos têm e a diária", () => {
    const text = compareRows(types).flatMap(({ label, values }) => [label, ...values]).join(" ");

    expect(text).not.toContain("Wi-Fi");
    expect(text).not.toContain("Diária");
  });

  it("funciona com qualquer número de tipos", () => {
    expect(compareRows([types[0]])).toHaveLength(1);
    // Com "d" sem nada, o Wi-Fi deixa de ser de todos e entra na linha.
    expect(compareRows([...types, makeType("d", [])])[1].values).toEqual([
      "Varanda, Wi-Fi",
      "Banheira, Wi-Fi",
      "Banheira, Sala de estar, Wi-Fi",
      NO,
    ]);
    expect(compareRows([])).toHaveLength(1);
  });

  it("com detalhes, ganha área, cama, piscina e lá fora, na ordem do cartão", () => {
    const milos = [makeType("suite-falesia", ["wifi"]), makeType("villa-enseada", ["wifi"], 3)];
    const labels = compareRows(milos).map(({ label }) => label);

    expect(labels).toEqual(["Área", "Hóspedes", "Cama", "Piscina", "Lá fora"]);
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
