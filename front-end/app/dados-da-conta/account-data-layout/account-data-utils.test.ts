import { describe, expect, it } from "vitest";
import { guestSince } from "./account-data-utils";

describe("guestSince", () => {
  it("diz o mês (em minúsculas) e o ano do cadastro", () => {
    expect(guestSince("2025-03-10T12:00:00Z")).toBe("Hóspede desde março de 2025");
  });

  it("conta o mês no relógio do hotel: 23h de 31/12 em UTC já é janeiro em Atenas", () => {
    expect(guestSince("2025-12-31T23:00:00Z")).toBe("Hóspede desde janeiro de 2026");
  });

  it("uma data que não se lê some (null)", () => {
    expect(guestSince("ontem")).toBeNull();
    expect(guestSince("")).toBeNull();
  });
});
