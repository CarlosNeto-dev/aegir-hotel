import { describe, expect, it } from "vitest";
import type { AccommodationType } from "@/app/_shared/lib/api/endpoints/accommodations";
import { withDetails } from "@/app/_shared/lib/data/suite-details";
import { featureText, indexFromHash, stepIndex } from "./accommodations-utils";

function type(code: string): AccommodationType {
  return {
    id: code,
    code,
    name: code,
    description: `Descrição da API de ${code}.`,
    capacity: 2,
    nightlyRate: 1000,
    photoUrl: `/photos/${code}.webp`,
    amenities: [],
  };
}

describe("stepIndex", () => {
  it("anda uma suíte para cada lado", () => {
    expect(stepIndex(2, 1, 6)).toBe(3);
    expect(stepIndex(2, -1, 6)).toBe(1);
  });

  it("para nas pontas, sem dar a volta", () => {
    expect(stepIndex(0, -1, 6)).toBe(0);
    expect(stepIndex(5, 1, 6)).toBe(5);
  });
});

describe("indexFromHash", () => {
  const codes = ["suite-falesia", "villa-enseada"];

  it("acha a suíte do endereço", () => {
    expect(indexFromHash("#villa-enseada", codes)).toBe(1);
  });

  it("começa na primeira sem hash ou com um código que não existe", () => {
    expect(indexFromHash("", codes)).toBe(0);
    expect(indexFromHash("#nao-existe", codes)).toBe(0);
  });

  it("um hash quebrado (link digitado errado) abre a primeira, sem derrubar a página", () => {
    expect(indexFromHash("#%E0%A4%A", codes)).toBe(0);
    expect(indexFromHash("#%", codes)).toBe(0);
  });
});

describe("featureText", () => {
  it("usa o kicker, o resumo e os fatos dos detalhes, sem a linha Hóspedes", () => {
    const falesia = withDetails(type("suite-falesia"));
    const text = featureText(falesia);

    expect(text.kicker).toBe("Terraços altos");
    expect(text.summary).toBe(falesia.details?.summary);
    expect(text.facts.map(([label]) => label)).toEqual(["Área", "Cama", "Unidades"]);
  });

  it("sem detalhes, mostra só a descrição da API", () => {
    const duna = withDetails(type("duna"));

    expect(featureText(duna)).toEqual({ kicker: null, summary: duna.description, facts: [] });
  });
});
