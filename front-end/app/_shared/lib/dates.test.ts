import { describe, expect, it } from "vitest";
import {
  countdownText,
  DAY_MS,
  dayAndMonth,
  daysBetween,
  dayToUtc,
  numericDate,
  shortMonth,
  todayInAthens,
  utcToDay,
} from "./dates";

describe("todayInAthens", () => {
  it("usa o dia de Atenas, não o do navegador", () => {
    expect(todayInAthens(new Date("2026-12-05T23:30:00-03:00"))).toBe("2026-12-06");
  });

  it("no meio do dia, o dia é o mesmo nos dois lugares", () => {
    expect(todayInAthens(new Date("2026-12-05T12:00:00Z"))).toBe("2026-12-05");
  });

  it("vira o dia à meia-noite de Atenas (UTC+2 no inverno)", () => {
    expect(todayInAthens(new Date("2026-12-05T21:59:59Z"))).toBe("2026-12-05");
    expect(todayInAthens(new Date("2026-12-05T22:00:00Z"))).toBe("2026-12-06");
  });

  it("no horário de verão (UTC+3), vira uma hora antes", () => {
    expect(todayInAthens(new Date("2026-07-05T20:59:59Z"))).toBe("2026-07-05");
    expect(todayInAthens(new Date("2026-07-05T21:00:00Z"))).toBe("2026-07-06");
  });
});

describe("contas de dia", () => {
  it("conta os dias entre dois dias, atravessando o ano e o horário de verão", () => {
    expect(daysBetween("2026-12-30", "2027-01-02")).toBe(3);
    expect(daysBetween("2027-03-27", "2027-03-29")).toBe(2);
    expect(daysBetween("2026-12-07", "2026-12-05")).toBe(-2);
  });

  it("vai e volta entre AAAA-MM-DD e UTC sem mudar o dia", () => {
    expect(utcToDay(dayToUtc("2026-01-01"))).toBe("2026-01-01");
    expect(utcToDay(dayToUtc("2026-12-31") + DAY_MS)).toBe("2027-01-01");
  });

  it("escreve o dia com o mês curto e o dia numérico", () => {
    expect(dayAndMonth("2027-01-05")).toBe("5 jan");
    expect(shortMonth(12)).toBe("dez");
    expect(numericDate("2026-01-01")).toBe("01/01/2026");
    expect(numericDate("20/12/2026")).toBe("20/12/2026");
  });
});

describe("countdownText", () => {
  it("diz Hoje, Amanhã e Em N dias", () => {
    expect(countdownText("2026-12-07", "2026-12-07")).toBe("Hoje");
    expect(countdownText("2026-12-08", "2026-12-07")).toBe("Amanhã");
    expect(countdownText("2026-12-18", "2026-12-07")).toBe("Em 11 dias");
  });

  it("um dia que já passou ainda diz Hoje", () => {
    expect(countdownText("2026-12-05", "2026-12-07")).toBe("Hoje");
  });
});
