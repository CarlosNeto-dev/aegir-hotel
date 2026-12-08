import { describe, expect, it } from "vitest";
import { twoDigits } from "./two-digits";

describe("twoDigits", () => {
  it("põe um zero na frente de um número de um dígito", () => {
    expect(twoDigits(1)).toBe("01");
    expect(twoDigits(9)).toBe("09");
  });

  it("deixa como está um número de dois dígitos", () => {
    expect(twoDigits(10)).toBe("10");
    expect(twoDigits(12)).toBe("12");
  });
});
