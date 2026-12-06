// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from "vitest";
import { markSeen, PANEL_KEY, panelOwners, wasSeen } from "./panel-memory";

describe("panelOwners", () => {
  it("dá a 2ª seção ao que a suíte tem e a 3ª ao percurso", () => {
    expect(panelOwners(5)).toEqual({ amenities: 1, rules: 2 });
    expect(panelOwners(3)).toEqual({ amenities: 1, rules: 2 });
  });

  it("com menos seções, a última fica com o que sobra", () => {
    expect(panelOwners(2)).toEqual({ amenities: 1, rules: 1 });
    expect(panelOwners(1)).toEqual({ amenities: 0, rules: 0 });
  });
});

describe("panel-memory", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("lembra o painel visto e grava a lista no localStorage", () => {
    expect(wasSeen("amenities")).toBe(false);

    markSeen("amenities");

    expect(wasSeen("amenities")).toBe(true);
    expect(wasSeen("rules")).toBe(false);
    expect(localStorage.getItem(PANEL_KEY)).toBe('["amenities"]');
  });

  it("não repete um painel já marcado", () => {
    markSeen("rules");
    markSeen("rules");

    expect(localStorage.getItem(PANEL_KEY)).toBe('["rules"]');
  });

  it("trata um valor estragado como nada visto", () => {
    localStorage.setItem(PANEL_KEY, "{lixo");
    expect(wasSeen("rules")).toBe(false);

    localStorage.setItem(PANEL_KEY, '{"amenities":true}');
    expect(wasSeen("amenities")).toBe(false);
  });

  it("não quebra quando o navegador bloqueia o storage", () => {
    const blocked = () => {
      throw new Error("bloqueado");
    };
    vi.stubGlobal("localStorage", { getItem: blocked, setItem: blocked });

    expect(wasSeen("amenities")).toBe(false);
    expect(() => markSeen("amenities")).not.toThrow();
  });
});
