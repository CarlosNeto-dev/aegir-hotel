import { describe, expect, it } from "vitest";
import { HERO_FLOOR, heroImageHeight } from "./story-layout";

describe("heroImageHeight", () => {
  it("com espaço de sobra, a foto fica na altura máxima", () => {
    expect(heroImageHeight(400, 260)).toBe(260);
  });

  it("com pouco espaço, a foto encolhe antes de o texto sair", () => {
    expect(heroImageHeight(120, 260)).toBe(120);
  });

  it("no piso, a foto ainda cabe com todo o texto", () => {
    expect(heroImageHeight(HERO_FLOOR, 260)).toBe(HERO_FLOOR);
  });

  it("abaixo do piso, não cabe: o texto precisa encurtar", () => {
    expect(heroImageHeight(HERO_FLOOR - 1, 260)).toBeNull();
  });

  it("o piso fica entre 96 e 110 px", () => {
    expect(HERO_FLOOR).toBeGreaterThanOrEqual(96);
    expect(HERO_FLOOR).toBeLessThanOrEqual(110);
  });
});
