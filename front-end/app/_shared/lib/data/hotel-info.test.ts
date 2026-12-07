import { describe, expect, it } from "vitest";
import { POLICIES, STAY } from "./hotel-info";

describe("hotel info", () => {
  it("uses the current cancellation window and omits the minimum-stay row", () => {
    const cancellation = POLICIES.find(([label]) => label === "Cancelamento");

    expect(cancellation).toBeDefined();
    expect(cancellation?.[1]).toContain("72 horas");
    expect(cancellation?.[1]).not.toContain("30 dias");
    expect(STAY.some(([label]) => label === "Estadia mínima")).toBe(false);
  });
});
