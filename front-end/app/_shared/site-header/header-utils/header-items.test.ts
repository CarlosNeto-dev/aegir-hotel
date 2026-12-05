import { describe, expect, it } from "vitest";
import { ACCOUNT_TABS, ACTIONS, NAV_ITEMS, NAV_LEFT, NAV_RIGHT } from "./header-items";

describe("ACCOUNT_TABS", () => {
  it("as abas da conta apontam para as páginas da conta", () => {
    expect(ACCOUNT_TABS.map((tab) => [tab.label, tab.href])).toEqual([
      ["Minhas reservas", "/minhas-reservas"],
      ["Pagamentos", "/pagamentos"],
    ]);
  });

  it("Dados da conta abre o mesmo painel do círculo da conta", () => {
    expect(ACTIONS.accountData).toEqual({ label: "Dados da conta", controls: ACTIONS.account.controls });
  });
});

describe("NAV_ITEMS", () => {
  it("leva cada item à âncora da própria seção", () => {
    NAV_ITEMS.forEach((item) => {
      expect(item.href).toBe(`#${item.id}`);
    });
  });

  it("não tem mais a seção de reserva", () => {
    expect(NAV_ITEMS.map(({ id }) => id)).not.toContain("reserva");
  });
});

describe("NAV_LEFT e NAV_RIGHT", () => {
  it("juntos mostram todo o menu, na ordem", () => {
    expect([...NAV_LEFT, ...NAV_RIGHT]).toEqual([...NAV_ITEMS]);
  });

  it("dividem o menu ao meio, com a esquerda levando um a mais quando é ímpar", () => {
    const difference = NAV_LEFT.length - NAV_RIGHT.length;

    expect(difference === 0 || difference === 1).toBe(true);
  });
});
