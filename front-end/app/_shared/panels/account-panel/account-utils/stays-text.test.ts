import { describe, expect, it } from "vitest";
import { BOOKINGS_MAX_PAGE_SIZE, type Booking } from "@/app/_shared/lib/api/endpoints/bookings";
import { staysText } from "./stays-text";

function booking(code: string, name: string, overrides: Partial<Booking> = {}): Booking {
  return {
    id: `${code}-${Math.random()}`,
    status: "CONFIRMADA",
    checkIn: "2026-12-18",
    checkOut: "2026-12-24",
    guests: 2,
    nightlyRate: 8700,
    total: 52200,
    accommodation: { code, name, photoUrl: `/photos/${code}.webp` },
    ...overrides,
  };
}

const FALESIA = booking("suite-falesia", "Suíte Falésia");
const MAR = booking("suite-mar", "Suíte Mar", { checkIn: "2026-10-02", checkOut: "2026-10-05" });
const JARDIM = booking("quarto-jardim", "Quarto Jardim");
const TORRE = booking("suite-torre", "Suíte Torre");

describe("staysText", () => {
  it("sem reservas não há texto", () => {
    expect(staysText([], false)).toBeNull();
  });

  it("conta as reservas e descreve a mais recente", () => {
    const text = staysText([FALESIA, MAR, JARDIM, TORRE, MAR], false);

    expect(text).toMatchObject({
      count: "5",
      noun: "reservas",
      lastTitle: "Suíte Falésia",
      lastDetail: "18 → 24 dez · 2 hóspedes",
    });
    expect(text?.photos.length).toBeLessThanOrEqual(3);
  });

  it("uma reserva de um hóspede fica no singular", () => {
    const text = staysText([booking("suite-mar", "Suíte Mar", { guests: 1 })], false);

    expect(text).toMatchObject({ count: "1", noun: "reserva", lastDetail: "18 → 24 dez · 1 hóspede" });
    expect(text?.photos).toHaveLength(1);
  });

  it("com mais páginas na API, o número vira 50+", () => {
    const many = Array.from({ length: BOOKINGS_MAX_PAGE_SIZE }, () => FALESIA);

    expect(staysText(many, true)?.count).toBe("50+");
  });

  it("a pilha mostra suítes distintas, na ordem da lista", () => {
    const text = staysText([FALESIA, FALESIA, MAR, JARDIM], false);

    expect(text?.photos).toEqual([
      { code: "suite-falesia", src: "/photos/suite-falesia.webp" },
      { code: "suite-mar", src: "/photos/suite-mar.webp" },
      { code: "quarto-jardim", src: "/photos/quarto-jardim.webp" },
    ]);
  });

  it("dá nome às suítes da pilha, como numa frase", () => {
    expect(staysText([FALESIA, FALESIA, MAR, JARDIM], false)?.suites).toBe(
      "Suíte Falésia, Suíte Mar e Quarto Jardim",
    );
    expect(staysText([FALESIA, MAR], false)?.suites).toBe("Suíte Falésia e Suíte Mar");
    expect(staysText([TORRE], false)?.suites).toBe("Suíte Torre");
  });

  it("guarda o id da última, para não repetir a faixa da próxima estadia", () => {
    expect(staysText([FALESIA, MAR], false)?.lastId).toBe(FALESIA.id);
  });
});
