import { describe, expect, it } from "vitest";
import type { Booking } from "@/app/_shared/lib/api/endpoints/bookings";
import { STATUS_LABELS, formatDay, groupBookings, plural, postcardWhen, stayDays } from "./my-bookings-utils";

const TODAY = "2026-12-07";

/* Uma reserva de exemplo; cada teste troca só o que importa para ele. */
function booking(id: string, overrides: Partial<Booking> = {}): Booking {
  return {
    id,
    status: "CONFIRMADA",
    checkIn: "2026-12-18",
    checkOut: "2026-12-24",
    guests: 2,
    nightlyRate: 8700,
    total: 52200,
    accommodation: { code: "suite-falesia", name: "Suíte Falésia", photoUrl: "/photos/a.webp" },
    ...overrides,
  };
}

/* Os ids de um grupo, para comparar a ordem. */
function ids(list: Booking[]): string[] {
  return list.map((item) => item.id);
}

describe("groupBookings", () => {
  it("tira a reserva da capa de todos os grupos", () => {
    const groups = groupBookings([booking("capa"), booking("outra")], "capa", TODAY);

    expect(ids(groups.upcoming)).toEqual(["outra"]);
    expect([...groups.toPay, ...groups.past, ...groups.cancelled]).toEqual([]);
  });

  it("pendente futura vai para A pagar", () => {
    const pending = booking("p", { status: "PENDENTE", checkOut: "2026-12-20" });

    expect(ids(groupBookings([pending], null, TODAY).toPay)).toEqual(["p"]);
  });

  it("confirmadas futuras em ordem de chegada", () => {
    const list = [
      booking("fev", { checkIn: "2027-02-01", checkOut: "2027-02-04" }),
      booking("dez", { checkIn: "2026-12-20", checkOut: "2026-12-22" }),
      booking("jan", { checkIn: "2027-01-05", checkOut: "2027-01-08" }),
    ];

    expect(ids(groupBookings(list, null, TODAY).upcoming)).toEqual(["dez", "jan", "fev"]);
  });

  it("estadia em andamento não passou", () => {
    const now = booking("agora", { checkIn: "2026-12-05", checkOut: "2026-12-09" });

    expect(ids(groupBookings([now], null, TODAY).upcoming)).toEqual(["agora"]);
  });

  it("check-out antes de hoje vai para Já passaram, a mais recente primeiro", () => {
    const list = [
      booking("nov", { checkIn: "2026-10-28", checkOut: "2026-11-01" }),
      booking("ontem", { checkIn: "2026-12-03", checkOut: "2026-12-06" }),
    ];

    expect(ids(groupBookings(list, null, TODAY).past)).toEqual(["ontem", "nov"]);
  });

  it("pendente que já passou vai para Já passaram", () => {
    const old = booking("velha", { status: "PENDENTE", checkIn: "2026-11-28", checkOut: "2026-12-01" });

    expect(ids(groupBookings([old], null, TODAY).past)).toEqual(["velha"]);
  });

  it("canceladas ficam juntas, em qualquer data", () => {
    const list = [
      booking("futura", { status: "CANCELADA" }),
      booking("antiga", { status: "CANCELADA", checkIn: "2026-01-02", checkOut: "2026-01-05" }),
    ];

    expect(ids(groupBookings(list, null, TODAY).cancelled)).toEqual(["futura", "antiga"]);
  });

  it("lista vazia dá quatro grupos vazios", () => {
    expect(groupBookings([], null, TODAY)).toEqual({
      toPay: [],
      upcoming: [],
      past: [],
      cancelled: [],
    });
  });
});

describe("stayDays", () => {
  it("dá o dia, o dia da semana e as noites", () => {
    expect(stayDays(booking("x"))).toEqual({
      checkIn: { date: "18 dez", weekday: "Sex" },
      checkOut: { date: "24 dez", weekday: "Qui" },
      nights: 6,
    });
  });

  it("atravessa a virada do ano sem errar as noites", () => {
    const newYear = booking("x", { checkIn: "2026-12-30", checkOut: "2027-01-02" });

    expect(stayDays(newYear)).toEqual({
      checkIn: { date: "30 dez", weekday: "Qua" },
      checkOut: { date: "2 jan", weekday: "Sáb" },
      nights: 3,
    });
  });
});

describe("plural", () => {
  it("usa o singular só para 1", () => {
    expect(plural(1, "noite", "noites")).toBe("1 noite");
    expect(plural(0, "cancelada", "canceladas")).toBe("0 canceladas");
    expect(plural(6, "noite", "noites")).toBe("6 noites");
  });
});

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
    });
  });
});

describe("postcardWhen", () => {
  it("conta os dias que faltam para uma confirmada", () => {
    expect(postcardWhen(booking("a"), TODAY)).toBe("Faltam 11 dias");
  });

  it("diz Amanhã e Hoje nos dois últimos dias", () => {
    expect(postcardWhen(booking("a", { checkIn: "2026-12-08" }), TODAY)).toBe("Amanhã");
    expect(postcardWhen(booking("a", { checkIn: "2026-12-07" }), TODAY)).toBe("Hoje");
  });

  it("não conta numa pendente, numa estadia que já começou nem numa que passou", () => {
    expect(postcardWhen(booking("a", { status: "PENDENTE" }), TODAY)).toBeNull();
    expect(postcardWhen(booking("a", { checkIn: "2026-12-05", checkOut: "2026-12-09" }), TODAY)).toBeNull();
    expect(postcardWhen(booking("a", { checkIn: "2026-11-02", checkOut: "2026-11-05" }), TODAY)).toBeNull();
  });
});
