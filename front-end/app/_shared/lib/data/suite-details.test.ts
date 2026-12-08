import { describe, expect, it } from "vitest";
import type { AccommodationType } from "@/app/_shared/lib/api/endpoints/accommodations";
import { SUITE_DETAILS, detailsFor, guestFacts, withDetails } from "./suite-details";

function makeType(code: string, overrides: Partial<AccommodationType> = {}): AccommodationType {
  return {
    id: `id-${code}`,
    code,
    name: `Nome da API ${code}`,
    description: "Descrição da API.",
    capacity: 4,
    nightlyRate: 9000,
    photoUrl: "/photos/da-api.webp",
    amenities: [{ code: "wifi", name: "Wi-Fi" }],
    ...overrides,
  };
}

describe("os detalhes das acomodações", () => {
  it("têm códigos únicos", () => {
    const codes = SUITE_DETAILS.map(({ code }) => code);

    expect(new Set(codes).size).toBe(codes.length);
  });

  it("trocam todos os {marcadores} pelos números da própria suíte", () => {
    const text = JSON.stringify(SUITE_DETAILS);

    expect(text).not.toMatch(/\{\w+\}/);
    expect(detailsFor("pavilhao-praia")?.highlights).toContain("Apenas duas unidades");
    expect(detailsFor("suite-falesia")?.facts).toContainEqual(["Unidades", "24, quatro delas adaptadas"]);
  });

  it("não guardam preço: a diária vem só da API", () => {
    SUITE_DETAILS.forEach((suite) => expect(suite).not.toHaveProperty("price"));
  });
});

describe("withDetails", () => {
  it("cai no que a API traz quando o código não tem detalhes (os antigos duna, mare, terraco)", () => {
    const view = withDetails(makeType("duna", { photoUrl: "/photos/suite-dune.webp" }));

    expect(view.details).toBeNull();
    expect(view.photos).toEqual([
      { src: "/photos/suite-dune.webp", room: "", caption: "Descrição da API." },
    ]);
  });

  it("deixa a API vencer: nome, diária, capacidade e descrição são os dela", () => {
    const view = withDetails(makeType("villa-enseada"));

    expect(view.details?.kicker).toBe("Sobre a enseada");
    expect(view).toMatchObject({
      name: "Nome da API villa-enseada",
      nightlyRate: 9000,
      capacity: 4,
      description: "Descrição da API.",
    });
  });

  it("põe a foto da API primeiro, mesmo quando ela não está nos detalhes", () => {
    const view = withDetails(makeType("villa-enseada"));

    expect(view.photos.map(({ src }) => src)).toEqual([
      "/photos/da-api.webp",
      "/photos/villa-cove.webp",
      "/photos/villa-living.webp",
    ]);
  });

  it("usa a legenda dos detalhes quando a foto da API é uma deles, sem repetir", () => {
    const view = withDetails(makeType("suite-falesia-piscina", { photoUrl: "/photos/suite-cliff-pool.webp" }));

    expect(view.photos.map(({ room }) => room)).toEqual(["piscina", "quarto", "banho"]);
    expect(view.photos[0].caption).toMatch(/^O terraço ao pôr do sol/);
  });
});

describe("guestFacts", () => {
  it("põe os hóspedes da API logo depois da área", () => {
    const facts = guestFacts(detailsFor("villa-enseada"), 6);
    const labels = facts.map(([label]) => label);

    expect(labels.indexOf("Hóspedes")).toBe(labels.indexOf("Área") + 1);
    expect(facts).toContainEqual(["Hóspedes", "Até 6"]);
  });

  it("sem detalhes, mostra só os hóspedes", () => {
    expect(guestFacts(null, 2)).toEqual([["Hóspedes", "Até 2"]]);
  });
});
