import { describe, expect, it } from "vitest";
import { HOLD_MS, deleteHoldReducer, pendingNotice } from "./delete-hold";

describe("deleteHoldReducer", () => {
  it("apertar começa a segurar; soltar antes volta ao repouso, sem excluir", () => {
    expect(deleteHoldReducer("idle", "press")).toBe("holding");
    expect(deleteHoldReducer("holding", "release")).toBe("idle");
  });

  it("só envia quando encheu segurando, e uma vez só", () => {
    expect(deleteHoldReducer("holding", "filled")).toBe("sending");
    expect(deleteHoldReducer("idle", "filled")).toBe("idle");
    expect(deleteHoldReducer("sending", "press")).toBe("sending");
    expect(deleteHoldReducer("sending", "filled")).toBe("sending");
  });

  it("a recusa volta ao repouso; a conta excluída não tem volta", () => {
    expect(deleteHoldReducer("sending", "refused")).toBe("failed");
    expect(deleteHoldReducer("failed", "reset")).toBe("idle");
    expect(deleteHoldReducer("sending", "accepted")).toBe("done");
    expect(deleteHoldReducer("done", "reset")).toBe("done");
    expect(deleteHoldReducer("done", "press")).toBe("done");
  });

  it("segurar para excluir leva mais que segurar para reservar", () => {
    expect(HOLD_MS).toBe(2000);
  });
});

describe("pendingNotice", () => {
  it("sem reservas não pagas, nada a dizer", () => {
    expect(pendingNotice(0)).toBeNull();
  });

  it("diz quantas serão canceladas, no singular e no plural", () => {
    expect(pendingNotice(1)).toBe("Você tem 1 reserva não paga; ela será cancelada.");
    expect(pendingNotice(2)).toBe("Você tem 2 reservas não pagas; elas serão canceladas.");
  });
});
