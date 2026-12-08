import { describe, expect, it } from "vitest";
import { todayInAthens } from "./dates";

describe("todayInAthens", () => {
  it("usa o dia de Atenas, não o do navegador", () => {
    expect(todayInAthens(new Date("2026-12-05T23:30:00-03:00"))).toBe("2026-12-06");
  });

  it("no meio do dia, o dia é o mesmo nos dois lugares", () => {
    expect(todayInAthens(new Date("2026-12-05T12:00:00Z"))).toBe("2026-12-05");
  });
});
