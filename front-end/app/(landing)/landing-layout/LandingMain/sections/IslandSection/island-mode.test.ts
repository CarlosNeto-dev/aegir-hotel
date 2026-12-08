import { describe, expect, it } from "vitest";
import { ISLAND_PHONE, pickIslandMode } from "./island-mode";

describe("pickIslandMode", () => {
  it("no celular, só os cartões (sem mapa), com ou sem movimento", () => {
    expect(pickIslandMode({ phone: true, lessMotion: false })).toBe("cards");
    expect(pickIslandMode({ phone: true, lessMotion: true })).toBe("cards");
  });

  it("fora do celular, a cena presa com movimento", () => {
    expect(pickIslandMode({ phone: false, lessMotion: false })).toBe("pin");
  });

  it("fora do celular, o mapa parado com menos movimento", () => {
    expect(pickIslandMode({ phone: false, lessMotion: true })).toBe("static");
  });
});

describe("ISLAND_PHONE", () => {
  it("é o corte do celular do site (abaixo de $tablet, 768px)", () => {
    expect(ISLAND_PHONE).toBe("(max-width: 767px)");
  });
});
