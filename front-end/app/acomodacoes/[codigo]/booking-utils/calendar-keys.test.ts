import { describe, expect, it } from "vitest";
import { keyTarget } from "./calendar-keys";

describe("keyTarget", () => {
  it("as setas andam um dia ou uma semana", () => {
    expect(keyTarget("2026-12-20", "ArrowRight")).toBe("2026-12-21");
    expect(keyTarget("2026-12-20", "ArrowLeft")).toBe("2026-12-19");
    expect(keyTarget("2026-12-20", "ArrowUp")).toBe("2026-12-13");
    expect(keyTarget("2026-12-31", "ArrowDown")).toBe("2027-01-07");
  });

  it("Home e End vão ao começo e ao fim da semana (domingo a sábado)", () => {
    expect(keyTarget("2026-12-23", "Home")).toBe("2026-12-20");
    expect(keyTarget("2026-12-23", "End")).toBe("2026-12-26");
  });

  it("PageUp e PageDown trocam o mês e prendem no último dia", () => {
    expect(keyTarget("2026-12-31", "PageDown")).toBe("2027-01-31");
    expect(keyTarget("2027-01-31", "PageDown")).toBe("2027-02-28");
    expect(keyTarget("2027-03-31", "PageUp")).toBe("2027-02-28");
  });

  it("outra tecla não move o foco", () => {
    expect(keyTarget("2026-12-20", "a")).toBeNull();
  });
});
