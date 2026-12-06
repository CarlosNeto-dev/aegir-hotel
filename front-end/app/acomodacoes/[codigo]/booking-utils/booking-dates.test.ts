import { describe, expect, it } from "vitest";
import {
  addDays,
  formatMonth,
  formatShortDate,
  monthGrid,
  monthOf,
  nightsBetween,
  shiftMonth,
} from "./booking-dates";

describe("monthOf", () => {
  it("tira o dia da data", () => {
    expect(monthOf("2026-12-20")).toBe("2026-12");
  });
});

describe("monthGrid", () => {
  it("começa no domingo: dezembro de 2026 começa numa terça", () => {
    expect(monthGrid("2026-12").slice(0, 3)).toEqual([null, null, "2026-12-01"]);
    expect(monthGrid("2026-12")).toHaveLength(33);
  });

  it("termina no último dia do mês, sem enchimento", () => {
    expect(monthGrid("2027-02").at(-1)).toBe("2027-02-28");
    expect(monthGrid("2028-02").at(-1)).toBe("2028-02-29");
  });
});

describe("shiftMonth", () => {
  it("atravessa a virada do ano nos dois sentidos", () => {
    expect(shiftMonth("2026-12", 1)).toBe("2027-01");
    expect(shiftMonth("2026-01", -1)).toBe("2025-12");
  });
});

describe("addDays", () => {
  it("atravessa o mês, o ano e o 29 de fevereiro", () => {
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDays("2028-03-01", -1)).toBe("2028-02-29");
  });
});

describe("nightsBetween", () => {
  it("conta as noites entre a chegada e a saída", () => {
    expect(nightsBetween("2026-12-20", "2026-12-24")).toBe(4);
    expect(nightsBetween("2026-12-30", "2027-01-02")).toBe(3);
  });

  it("nunca fica negativa nem conta o mesmo dia", () => {
    expect(nightsBetween("2026-12-24", "2026-12-20")).toBe(0);
    expect(nightsBetween("2026-12-20", "2026-12-20")).toBe(0);
  });
});

describe("formatShortDate", () => {
  it("escreve o dia, o mês curto e o ano", () => {
    expect(formatShortDate("2026-12-20")).toBe("20 dez 2026");
    expect(formatShortDate("2027-01-05")).toBe("5 jan 2027");
  });
});

describe("formatMonth", () => {
  it("escreve o mês por extenso e o ano", () => {
    expect(formatMonth("2026-12")).toBe("Dezembro 2026");
  });
});
