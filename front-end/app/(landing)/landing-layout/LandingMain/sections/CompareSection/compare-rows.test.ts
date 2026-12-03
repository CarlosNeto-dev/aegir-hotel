import { describe, expect, it } from "vitest";
import type { AccommodationType } from "@/app/_shared/lib/api/endpoints/accommodations";
import { compareRows, NO, YES } from "./compare-rows";

const AMENITY: Record<string, string> = {
  wifi: "Wi-Fi",
  banheira: "Banheira",
  varanda: "Varanda",
  sala: "Sala de estar",
};

function makeType(code: string, nightlyRate: number, amenities: string[]): AccommodationType {
  return {
    id: code,
    code,
    name: code,
    description: "",
    capacity: 2,
    nightlyRate,
    photoUrl: `/photos/${code}.webp`,
    amenities: amenities.map((amenity) => ({ code: amenity, name: AMENITY[amenity] })),
  };
}

describe("compareRows", () => {
  const types = [
    makeType("a", 1280, ["wifi", "varanda"]),
    makeType("b", 2150, ["wifi", "banheira"]),
    makeType("c", 3600, ["banheira", "wifi", "sala"]),
  ];

  it("começa por hóspedes, diária e o que todos têm", () => {
    const [guests, rate, shared] = compareRows(types);

    expect(guests).toEqual({ label: "Hóspedes", kind: "text", values: ["Até 2", "Até 2", "Até 2"] });
    expect(rate.values).toEqual(["R$ 1.280", "R$ 2.150", "R$ 3.600"]);
    expect(shared).toMatchObject({ label: "Em todas", kind: "shared", values: ["Wi-Fi", "Wi-Fi", "Wi-Fi"] });
  });

  it("dá uma linha a cada amenidade restante, em ordem de nome", () => {
    const rest = compareRows(types).slice(3);

    expect(rest.map(({ label }) => label)).toEqual(["Banheira", "Sala de estar", "Varanda"]);
    expect(rest[0].values).toEqual([NO, YES, YES]);
    expect(rest.every(({ kind }) => kind === "check")).toBe(true);
  });

  it("funciona com qualquer número de tipos", () => {
    expect(compareRows([types[0]])).toHaveLength(3);
    expect(compareRows([...types, makeType("d", 900, [])])[2].values).toEqual([NO, NO, NO, NO]);
    expect(compareRows([])).toHaveLength(3);
  });
});
