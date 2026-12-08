import { describe, expect, it } from "vitest";
import { HOLD_MS, holdReducer } from "./hold-machine";

describe("holdReducer", () => {
  it("apertar começa a segurar; soltar antes volta ao repouso", () => {
    expect(holdReducer("idle", "press")).toBe("holding");
    expect(holdReducer("holding", "release")).toBe("idle");
  });

  it("só envia quando encheu segurando", () => {
    expect(holdReducer("holding", "filled")).toBe("sending");
    expect(holdReducer("idle", "filled")).toBe("idle");
  });

  it("enviando, apertar de novo não envia outra vez", () => {
    expect(holdReducer("sending", "press")).toBe("sending");
    expect(holdReducer("sending", "filled")).toBe("sending");
  });

  it("a resposta da API decide verde ou vermelho", () => {
    expect(holdReducer("sending", "accepted")).toBe("done");
    expect(holdReducer("sending", "refused")).toBe("failed");
  });

  it("a recusa volta ao repouso; o sucesso fica", () => {
    expect(holdReducer("failed", "reset")).toBe("idle");
    expect(holdReducer("done", "press")).toBe("done");
    expect(holdReducer("done", "reset")).toBe("done");
  });
});

describe("sessão que terminou no meio", () => {
  it("enviando, reset volta ao repouso sem verde nem vermelho", () => {
    expect(holdReducer("sending", "reset")).toBe("idle");
  });
});

describe("eventos fora de hora não mudam nada", () => {
  it("recusada, apertar não começa a segurar", () => {
    expect(holdReducer("failed", "press")).toBe("failed");
  });

  it("aceita, um enchimento atrasado não envia de novo", () => {
    expect(holdReducer("done", "filled")).toBe("done");
  });

  it("em repouso, uma resposta perdida da API não pinta verde", () => {
    expect(holdReducer("idle", "accepted")).toBe("idle");
  });
});

describe("HOLD_MS", () => {
  it("segurar uma ação sem volta leva mais que segurar para reservar", () => {
    expect(HOLD_MS.book).toBe(1200);
    expect(HOLD_MS.danger).toBe(2000);
    expect(HOLD_MS.danger).toBeGreaterThan(HOLD_MS.book);
  });
});
