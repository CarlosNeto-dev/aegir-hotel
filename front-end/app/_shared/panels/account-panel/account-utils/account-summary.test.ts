import { describe, expect, it } from "vitest";
import { paymentSummary, staySummary } from "./account-summary";

describe("staySummary", () => {
  it("sem lista da API, ou sem estadia, não mostra nada", () => {
    expect(staySummary(null)).toBeNull();
    expect(staySummary({ upcoming: 0, past: 0 })).toBeNull();
  });

  it("conta no singular e no plural", () => {
    expect(staySummary({ upcoming: 1, past: 2 })).toBe("1 próxima · 2 passadas");
    expect(staySummary({ upcoming: 2, past: 1 })).toBe("2 próximas · 1 passada");
  });

  it("mostra só a parte que existe", () => {
    expect(staySummary({ upcoming: 0, past: 3 })).toBe("3 passadas");
    expect(staySummary({ upcoming: 1, past: 0 })).toBe("1 próxima");
  });
});

describe("paymentSummary", () => {
  it("sem pagamento, não mostra nada", () => {
    expect(paymentSummary(null)).toBeNull();
    expect(paymentSummary(0)).toBeNull();
  });

  it("conta os pagos e chama para os recibos", () => {
    expect(paymentSummary(1)).toBe("1 pago · ver recibos");
    expect(paymentSummary(2)).toBe("2 pagos · ver recibos");
  });
});
