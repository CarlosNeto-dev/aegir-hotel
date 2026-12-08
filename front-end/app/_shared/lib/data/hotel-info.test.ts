import { describe, expect, it } from "vitest";
import { CANCEL_HOURS, CHECK_IN, CHECK_IN_HOUR, POLICIES, STAY } from "./hotel-info";

describe("hotel info", () => {
  it("uses the current cancellation window and omits the minimum-stay row", () => {
    const cancellation = POLICIES.find(([label]) => label === "Cancelamento");

    expect(cancellation).toBeDefined();
    expect(cancellation?.[1]).toContain(`${CANCEL_HOURS} horas`);
    expect(cancellation?.[1]).not.toContain("30 dias");
    expect(STAY.some(([label]) => label === "Estadia mínima")).toBe(false);
  });

  it("writes the check-in text from the same hour the deadline counts from", () => {
    expect(CHECK_IN).toBe(`${CHECK_IN_HOUR}h`);
    expect(STAY.find(([label]) => label === "Check-in")?.[1]).toContain(CHECK_IN);
  });
});
