import { describe, expect, it } from "vitest";
import { DELETE_LABELS, pendingNotice } from "./delete-hold";

describe("DELETE_LABELS", () => {
  it("fala de excluir a conta, sem volta", () => {
    expect(DELETE_LABELS.verb).toBe("excluir");
    expect(DELETE_LABELS.keeps).toBe("Soltar antes não exclui.");
    expect(DELETE_LABELS.done).toBe("Conta excluída");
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
