import { describe, expect, it } from "vitest";
import type { SuiteView } from "@/app/_shared/lib/data/suite-details";
import {
  clampGuests,
  estimateTotal,
  firstParam,
  initialGuests,
  pickDate,
  resolveSuite,
  type Stay,
} from "./booking-state";

const cliff = { code: "suite-falesia" } as SuiteView;
const cove = { code: "villa-enseada" } as SuiteView;
const empty: Stay = { checkIn: null, checkOut: null, guests: 2 };

describe("firstParam", () => {
  it("fica com o primeiro valor de um parâmetro repetido", () => {
    expect(firstParam(["a", "b"])).toBe("a");
  });

  it("trata vazio e ausente como nenhum código", () => {
    expect(firstParam("")).toBeNull();
    expect(firstParam(undefined)).toBeNull();
  });
});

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
