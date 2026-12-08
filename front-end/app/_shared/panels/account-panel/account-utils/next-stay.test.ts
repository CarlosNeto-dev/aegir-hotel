import { describe, expect, it } from "vitest";
import type { Booking } from "@/app/_shared/lib/api/endpoints/bookings";
import { nextStayText } from "./next-stay";

const BOOKING: Booking = {
  id: "0199a3c4-5e6f-7a8b-9c0d-1e2f3a4b5c6d",
  status: "PENDENTE",
  checkIn: "2026-12-20",
  checkOut: "2026-12-24",
  guests: 2,
  nightlyRate: 8700,
  total: 34800,
  accommodation: { code: "suite-falesia", name: "Suíte Falésia", photoUrl: "/photos/suite-cliff.webp" },
};

describe("nextStayText", () => {
  it("diz quanto falta, a suíte, as datas e os hóspedes, e a frase inteira para o leitor de tela", () => {
    expect(nextStayText(BOOKING, "2026-12-07")).toEqual({
      when: "Em 13 dias",
      title: "Suíte Falésia",
      detail: "20 → 24 dez · 2 hóspedes",
      label: "Sua próxima estadia: Suíte Falésia, de 20 a 24 de dezembro, 2 hóspedes, em 13 dias",
    });
  });

  it("na véspera diz Amanhã, nunca Em 1 dias", () => {
    const text = nextStayText(BOOKING, "2026-12-19");

    expect(text.when).toBe("Amanhã");
    expect(text.label.endsWith(", amanhã")).toBe(true);
  });

  it("no dia da chegada diz Hoje, nunca Em 0 dias", () => {
    const text = nextStayText(BOOKING, "2026-12-20");

    expect(text.when).toBe("Hoje");
    expect(text.label.endsWith(", hoje")).toBe(true);
  });

  it("saída noutro ano mostra os dois meses", () => {
    const text = nextStayText({ ...BOOKING, checkIn: "2026-12-30", checkOut: "2027-01-02" }, "2026-12-07");

    expect(text.detail.startsWith("30 dez → 2 jan")).toBe(true);
    expect(text.label).toContain("de 30 de dezembro a 2 de janeiro");
  });

  it("saída noutro mês do mesmo ano mostra os dois meses", () => {
    const text = nextStayText({ ...BOOKING, checkIn: "2026-11-28", checkOut: "2026-12-02" }, "2026-11-01");

    expect(text.detail.startsWith("28 nov → 2 dez")).toBe(true);
  });

  it("um hóspede fica no singular", () => {
    expect(nextStayText({ ...BOOKING, guests: 1 }, "2026-12-07").detail.endsWith("· 1 hóspede")).toBe(true);
  });
});
