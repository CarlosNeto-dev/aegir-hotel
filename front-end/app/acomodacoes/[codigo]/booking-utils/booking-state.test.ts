import { describe, expect, it } from "vitest";
import type { SuiteView } from "@/app/_shared/lib/data/suite-details";
import {
  canBook,
  clampGuests,
  dayDisabled,
  estimateTotal,
  initialGuests,
  nextDateStep,
  pickDate,
  resolveSuite,
  type Stay,
} from "./booking-state";

const cliff = { code: "suite-falesia" } as SuiteView;
const cove = { code: "villa-enseada" } as SuiteView;
const empty: Stay = { checkIn: null, checkOut: null, guests: 2 };

describe("resolveSuite", () => {
  it("acha a suíte pelo código", () => {
    expect(resolveSuite([cliff, cove], "villa-enseada")).toBe(cove);
  });

  it("cai na primeira com código inválido ou sem código", () => {
    expect(resolveSuite([cliff, cove], "nao-existe")).toBe(cliff);
    expect(resolveSuite([cliff, cove], null)).toBe(cliff);
  });

  it("sem catálogo, não há suíte", () => {
    expect(resolveSuite([], "suite-falesia")).toBeNull();
  });
});

describe("hóspedes", () => {
  it("começa em dois, ou na capacidade se ela for menor", () => {
    expect(initialGuests(4)).toBe(2);
    expect(initialGuests(1)).toBe(1);
  });

  it("fica entre um e a capacidade", () => {
    expect(clampGuests(4, 2)).toBe(2);
    expect(clampGuests(0, 2)).toBe(1);
    expect(clampGuests(2, 4)).toBe(2);
  });
});

describe("pickDate", () => {
  it("guarda a chegada", () => {
    expect(pickDate(empty, "checkIn", "2026-12-20")).toEqual({ ...empty, checkIn: "2026-12-20" });
  });

  it("uma saída antes da chegada vira a nova chegada", () => {
    expect(pickDate({ ...empty, checkIn: "2026-12-20" }, "checkOut", "2026-12-18")).toEqual({
      ...empty,
      checkIn: "2026-12-18",
      checkOut: null,
    });
  });

  it("uma chegada depois da saída limpa a saída", () => {
    const stay = { ...empty, checkIn: "2026-12-20", checkOut: "2026-12-24" };
    expect(pickDate(stay, "checkIn", "2026-12-26")).toEqual({
      ...empty,
      checkIn: "2026-12-26",
      checkOut: null,
    });
  });

  it("uma saída sem chegada vira a chegada", () => {
    expect(pickDate(empty, "checkOut", "2026-12-24")).toEqual({ ...empty, checkIn: "2026-12-24" });
  });
});

describe("nextDateStep", () => {
  const stay = (checkIn: string | null, checkOut: string | null): Stay => ({ checkIn, checkOut, guests: 2 });

  it("depois da chegada vem sempre a saída, mesmo com a saída antiga guardada", () => {
    expect(nextDateStep("checkIn", "2027-07-09", stay("2027-07-09", null))).toBe("checkOut");
    expect(nextDateStep("checkIn", "2027-07-09", stay("2027-07-09", "2027-07-12"))).toBe("checkOut");
  });

  it("escolhida a saída, o calendário fecha", () => {
    expect(nextDateStep("checkOut", "2027-07-12", stay("2027-07-09", "2027-07-12"))).toBeNull();
  });

  it("na saída, um dia antes da chegada vira a nova chegada e o calendário continua na saída", () => {
    expect(nextDateStep("checkOut", "2027-07-05", stay("2027-07-05", "2027-07-12"))).toBe("checkOut");
  });
});

describe("estimateTotal", () => {
  it("multiplica as noites pela diária", () => {
    const stay = { ...empty, checkIn: "2026-12-20", checkOut: "2026-12-24" };
    expect(estimateTotal(stay, 11700)).toEqual({ nights: 4, total: 46800 });
  });

  it("sem as duas datas, não há total", () => {
    expect(estimateTotal(empty, 11700)).toBeNull();
    expect(estimateTotal({ ...empty, checkIn: "2026-12-20" }, 11700)).toBeNull();
  });
});

describe("limites das datas", () => {
  const today = "2026-12-06";
  const withCheckIn: Stay = { checkIn: "2026-12-10", checkOut: null, guests: 2 };

  it("a chegada vai de hoje até 365 dias depois", () => {
    expect(dayDisabled("checkIn", "2026-12-05", empty, today)).toBe(true);
    expect(dayDisabled("checkIn", "2026-12-06", empty, today)).toBe(false);
    expect(dayDisabled("checkIn", "2027-12-06", empty, today)).toBe(false);
    expect(dayDisabled("checkIn", "2027-12-07", empty, today)).toBe(true);
  });

  it("com chegada, a saída vai até 30 noites depois dela", () => {
    expect(dayDisabled("checkOut", "2027-01-09", withCheckIn, today)).toBe(false);
    expect(dayDisabled("checkOut", "2027-01-10", withCheckIn, today)).toBe(true);
  });

  it("sem chegada, a saída vira chegada e segue a regra da chegada", () => {
    expect(dayDisabled("checkOut", "2027-12-06", empty, today)).toBe(false);
    expect(dayDisabled("checkOut", "2027-12-07", empty, today)).toBe(true);
    expect(dayDisabled("checkOut", "2026-12-05", empty, today)).toBe(true);
  });
});

describe("canBook", () => {
  const today = "2026-12-06";
  const valid: Stay = { checkIn: "2026-12-10", checkOut: "2026-12-13", guests: 2 };

  it("libera com chegada, saída e hóspedes dentro da capacidade", () => {
    expect(canBook(valid, 2, today)).toBe(true);
  });

  it("bloqueia sem saída ou sem chegada", () => {
    expect(canBook({ ...valid, checkOut: null }, 2, today)).toBe(false);
    expect(canBook({ ...valid, checkIn: null }, 2, today)).toBe(false);
  });

  it("bloqueia hóspedes fora de 1..capacidade", () => {
    expect(canBook({ ...valid, guests: 0 }, 2, today)).toBe(false);
    expect(canBook({ ...valid, guests: 3 }, 2, today)).toBe(false);
  });

  it("bloqueia mais de 30 noites, chegada no passado ou além de 365 dias", () => {
    expect(canBook({ ...valid, checkOut: "2027-01-10" }, 2, today)).toBe(false);
    expect(canBook({ ...valid, checkIn: "2026-12-05" }, 2, today)).toBe(false);
    expect(canBook({ checkIn: "2027-12-07", checkOut: "2027-12-09", guests: 2 }, 2, today)).toBe(false);
  });

  it("bloqueia saída que não fica depois da chegada", () => {
    expect(canBook({ ...valid, checkOut: "2026-12-10" }, 2, today)).toBe(false);
  });
});

describe("bordas", () => {
  const today = "2026-12-06";

  it("canBook aceita exatamente 30 noites", () => {
    expect(canBook({ checkIn: "2026-12-10", checkOut: "2027-01-09", guests: 2 }, 2, today)).toBe(true);
  });

  it("canBook aceita a chegada exatamente 365 dias depois de hoje", () => {
    expect(canBook({ checkIn: "2027-12-06", checkOut: "2027-12-08", guests: 2 }, 2, today)).toBe(true);
  });

  it("uma chegada nova antes da saída guardada mantém a saída", () => {
    const stay: Stay = { checkIn: "2026-12-10", checkOut: "2026-12-14", guests: 2 };
    expect(pickDate(stay, "checkIn", "2026-12-08")).toEqual({ ...stay, checkIn: "2026-12-08" });
  });

  it("estimateTotal com a saída no dia da chegada, ou antes dela, não dá total", () => {
    expect(estimateTotal({ checkIn: "2026-12-10", checkOut: "2026-12-10", guests: 2 }, 8700)).toBeNull();
    expect(estimateTotal({ checkIn: "2026-12-10", checkOut: "2026-12-09", guests: 2 }, 8700)).toBeNull();
  });

  it("na saída, o próprio dia da chegada fica livre: tocá-lo recomeça a estadia por ele", () => {
    const stay: Stay = { checkIn: "2026-12-10", checkOut: null, guests: 2 };
    expect(dayDisabled("checkOut", "2026-12-10", stay, today)).toBe(false);
    expect(pickDate(stay, "checkOut", "2026-12-10")).toEqual({ ...stay, checkIn: "2026-12-10", checkOut: null });
  });
});
