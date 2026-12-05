import { describe, expect, it } from "vitest";
import { STATUS_LABELS, formatDay } from "./my-bookings-utils";

describe("formatDay", () => {
  it("escreve o dia como no Brasil", () => {
    expect(formatDay("2026-12-20")).toBe("20/12/2026");
  });

  it("não muda o dia em fuso nenhum (não passa por Date)", () => {
    expect(formatDay("2026-01-01")).toBe("01/01/2026");
  });

  it("devolve como veio o que não for AAAA-MM-DD", () => {
    expect(formatDay("20/12/2026")).toBe("20/12/2026");
  });
});

describe("STATUS_LABELS", () => {
  it("dá um rótulo em português para cada status da API", () => {
    expect(STATUS_LABELS).toEqual({
      PENDENTE: "Pendente",
      CONFIRMADA: "Confirmada",
      CANCELADA: "Cancelada",
      CHECK_IN_REALIZADO: "Check-in realizado",
      CHECK_OUT_REALIZADO: "Check-out realizado",
    });
  });
});
