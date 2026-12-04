import { describe, expect, it } from "vitest";
import type { AccommodationType } from "../api/endpoints/accommodations";
import { hotelCounts } from "./hotel-counts";
import { SUITE_DETAILS } from "./suite-details";

function makeType(code: string, capacity = 2): AccommodationType {
  return {
    id: code,
    code,
    name: code,
    description: "",
    capacity,
    nightlyRate: 1000,
    photoUrl: `/photos/${code}.webp`,
    amenities: [],
  };
}

/* O catálogo depois da migração 0005: os seis tipos de Milos. */
/* A capacidade que a API manda para cada tipo, na ordem de SUITE_DETAILS. */
const MILOS_GUESTS = [2, 2, 3, 5, 2, 6];
const MILOS = SUITE_DETAILS.map(({ code }, index) => makeType(code, MILOS_GUESTS[index]));

/* O catálogo de hoje na develop: três tipos sem detalhes no front. */
const OLD = ["duna", "mare", "terraco"].map((code) => makeType(code));

describe("hotelCounts", () => {
  it("soma as chaves dos seis tipos de Milos", () => {
    expect(hotelCounts(MILOS)).toEqual({ keys: 60, categories: 6, staff: 180, maxGuests: 6 });
  });

  it("não conta nada com os três tipos antigos: o texto usa frases sem número", () => {
    expect(hotelCounts(OLD)).toBeNull();
  });

  it("não conta nada quando um só código não tem detalhes", () => {
    expect(hotelCounts([...MILOS, makeType("novo")])).toBeNull();
  });

  it("não conta nada sem catálogo (carregando, erro ou vazio)", () => {
    expect(hotelCounts(null)).toBeNull();
    expect(hotelCounts(undefined)).toBeNull();
    expect(hotelCounts([])).toBeNull();
  });

  it("conta só os tipos que a API mandou", () => {
    expect(hotelCounts(MILOS.slice(0, 2))).toMatchObject({ keys: 40, categories: 2 });
  });
});
