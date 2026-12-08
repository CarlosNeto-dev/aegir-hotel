import { describe, expect, it } from "vitest";
import type { Booking } from "@/app/_shared/lib/api/endpoints/bookings";
import { cancelDeadline, cancelNote, closedNote, deadlineLabel, deadlinePassed } from "./cancel-deadline";

function booking(overrides: Partial<Booking> = {}): Booking {
  return {
    id: "r1",
    status: "CONFIRMADA",
    checkIn: "2026-12-20",
    checkOut: "2026-12-24",
    guests: 2,
    nightlyRate: 8700,
    total: 34800,
    accommodation: { code: "suite-falesia", name: "Suíte Falésia", photoUrl: "/photos/a.webp" },
    ...overrides,
  };
}

describe("cancelDeadline", () => {
  it("no inverno (UTC+2): 15h de Atenas na chegada, menos 72 horas", () => {
    expect(cancelDeadline("2026-12-20").toISOString()).toBe("2026-12-17T13:00:00.000Z");
  });

  it("no verão (UTC+3): 15h de Atenas são 12h em UTC", () => {
    expect(cancelDeadline("2026-07-10").toISOString()).toBe("2026-07-07T12:00:00.000Z");
  });

  it("perto do fim do horário de verão, as 72 horas são de relógio de verdade", () => {
    // Chegada no inverno (26/10), prazo ainda no verão: 16h de Atenas no dia 23.
    expect(cancelDeadline("2026-10-26").toISOString()).toBe("2026-10-23T13:00:00.000Z");
    expect(deadlineLabel(cancelDeadline("2026-10-26"))).toBe("23 de outubro, às 16h");
  });

  it("perto do começo do horário de verão, o prazo cai às 14h de Atenas", () => {
    expect(cancelDeadline("2027-03-29").toISOString()).toBe("2027-03-26T12:00:00.000Z");
    expect(deadlineLabel(cancelDeadline("2027-03-29"))).toBe("26 de março, às 14h");
  });
});

describe("deadlinePassed", () => {
  it("como a API: no instante exato ainda pode; um milésimo depois, não", () => {
    const deadline = cancelDeadline("2026-12-20").getTime();

    expect(deadlinePassed(booking(), new Date(deadline))).toBe(false);
    expect(deadlinePassed(booking(), new Date(deadline + 1))).toBe(true);
  });

  it("a pendente não tem prazo", () => {
    const late = new Date("2026-12-19T20:00:00Z");

    expect(deadlinePassed(booking({ status: "PENDENTE" }), late)).toBe(false);
  });
});

describe("as frases", () => {
  it("na confirmada, até quando o valor volta", () => {
    expect(cancelNote(booking())).toBe("Cancelando até 17 de dezembro, às 15h, o valor total é reembolsado.");
  });

  it("na pendente, que não há o que devolver", () => {
    expect(cancelNote(booking({ status: "PENDENTE" }))).toBe("Ainda não foi paga: não há valor a reembolsar.");
  });

  it("depois do prazo, quando ele terminou", () => {
    expect(closedNote(booking())).toBe("O prazo para cancelar terminou em 17 de dezembro, às 15h.");
  });
});
