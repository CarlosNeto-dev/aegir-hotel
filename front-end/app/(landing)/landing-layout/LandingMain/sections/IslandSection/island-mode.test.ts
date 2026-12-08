import { describe, expect, it } from "vitest";
import { foldsCards, ISLAND_PHONE, pickIslandMode } from "./island-mode";

describe("pickIslandMode", () => {
  it("com movimento, a cena presa em qualquer tela (o celular também tem o mapa)", () => {
    expect(pickIslandMode({ lessMotion: false })).toBe("pin");
  });

  it("com menos movimento, o mapa parado", () => {
    expect(pickIslandMode({ lessMotion: true })).toBe("static");
  });
});

describe("foldsCards", () => {
  it("no celular, na cena presa, o cartão fica recolhido", () => {
    expect(foldsCards({ mode: "pin", phone: true })).toBe(true);
  });

  it("fora do celular, o cartão fica sempre aberto", () => {
    expect(foldsCards({ mode: "pin", phone: false })).toBe(false);
  });

  it("no mapa parado, os cartões são a lista: nunca recolhem", () => {
    expect(foldsCards({ mode: "static", phone: true })).toBe(false);
  });
});

describe("ISLAND_PHONE", () => {
  it("é o corte do celular do site (abaixo de $tablet, 768px)", () => {
    expect(ISLAND_PHONE).toBe("(max-width: 767px)");
  });
});
