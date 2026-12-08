import { describe, expect, it } from "vitest";
import { clockText, milosNow, sunTimes } from "./sun";

const ATHENS = { lat: 37.98, lon: 23.73 };

/* "07:37" → 457, para comparar com tolerância. */
function at(text: string): number {
  const [hours, minutes] = text.split(":").map(Number);
  return hours * 60 + minutes;
}

describe("sunTimes", () => {
  it("Atenas no solstício de inverno: nasce ~07:37 e se põe ~17:10", () => {
    const { sunrise, sunset } = sunTimes("2026-12-21", ATHENS);

    expect(Math.abs(sunrise - at("07:37"))).toBeLessThanOrEqual(3);
    expect(Math.abs(sunset - at("17:10"))).toBeLessThanOrEqual(3);
  });

  it("Atenas no solstício de verão, já no horário de verão: ~06:02 e ~20:51", () => {
    const { sunrise, sunset } = sunTimes("2026-06-21", ATHENS);

    expect(Math.abs(sunrise - at("06:02"))).toBeLessThanOrEqual(3);
    expect(Math.abs(sunset - at("20:51"))).toBeLessThanOrEqual(3);
  });

  it("Milos é o lugar padrão", () => {
    const { sunrise, sunset } = sunTimes("2026-12-07");

    expect(sunrise).toBeGreaterThanOrEqual(at("07:00"));
    expect(sunrise).toBeLessThanOrEqual(at("07:25"));
    expect(sunset).toBeGreaterThanOrEqual(at("16:55"));
    expect(sunset).toBeLessThanOrEqual(at("17:15"));
  });

  it("no dia da troca de horário o nascer pula uma hora", () => {
    const before = sunTimes("2026-03-28").sunrise;
    const after = sunTimes("2026-03-29").sunrise;

    expect(Math.abs(after - before - 60)).toBeLessThanOrEqual(4);
  });
});

describe("milosNow", () => {
  it("lê a hora e o dia de Atenas, não os do navegador", () => {
    expect(milosNow(new Date("2026-12-07T12:12:00Z"))).toEqual({
      day: "2026-12-07",
      minutes: 852,
      weekday: "Segunda",
      dayLabel: "Segunda, 7 dez",
    });
  });

  it("no verão (+3) a meia-noite de lá já é o dia seguinte", () => {
    const now = milosNow(new Date("2026-07-01T21:30:00Z"));

    expect(now.day).toBe("2026-07-02");
    expect(now.minutes).toBe(30);
    expect(now.dayLabel).toBe("Quinta, 2 jul");
  });
});

describe("clockText", () => {
  it("escreve os minutos do dia como HH:MM", () => {
    expect(clockText(852)).toBe("14:12");
    expect(clockText(5)).toBe("00:05");
  });
});
