import { describe, expect, it } from "vitest";
import { HOLD_MS, dangerHoldReducer } from "./danger-hold";

describe("dangerHoldReducer", () => {
  it("apertar começa a segurar; soltar antes volta ao repouso, sem enviar", () => {
    expect(dangerHoldReducer("idle", "press")).toBe("holding");
    expect(dangerHoldReducer("holding", "release")).toBe("idle");
  });

  it("só envia quando encheu segurando, e uma vez só", () => {
    expect(dangerHoldReducer("holding", "filled")).toBe("sending");
    expect(dangerHoldReducer("idle", "filled")).toBe("idle");
    expect(dangerHoldReducer("sending", "press")).toBe("sending");
    expect(dangerHoldReducer("sending", "filled")).toBe("sending");
  });

  it("a recusa volta ao repouso; o pedido aceito não tem volta", () => {
    expect(dangerHoldReducer("sending", "refused")).toBe("failed");
    expect(dangerHoldReducer("failed", "reset")).toBe("idle");
    expect(dangerHoldReducer("sending", "accepted")).toBe("done");
    expect(dangerHoldReducer("done", "reset")).toBe("done");
    expect(dangerHoldReducer("done", "press")).toBe("done");
  });

  it("segurar uma ação sem volta leva mais que segurar para reservar", () => {
    expect(HOLD_MS).toBe(2000);
  });
});
