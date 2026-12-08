import { describe, expect, it } from "vitest";
import { CTA, PAGES, codeFromAddress, pageLabel, suitePage } from "./pages";

describe("PAGES", () => {
  it("aponta para as pastas de rota do app", () => {
    expect(PAGES).toEqual({
      accommodations: "/acomodacoes",
      myBookings: "/minhas-reservas",
      accountData: "/dados-da-conta",
      resetPassword: "/redefinir-senha",
      pix: "/pix",
      confirmEmail: "/confirmar-email",
    });
  });
});

describe("CTA", () => {
  it("leva o Reservar à página das acomodações, não a uma âncora", () => {
    expect(CTA.href).toBe(PAGES.accommodations);
  });
});

describe("suitePage", () => {
  it("monta o endereço da página de uma suíte dentro de Acomodações", () => {
    expect(suitePage("villa-enseada")).toBe("/acomodacoes/villa-enseada");
    expect(suitePage("a b")).toBe("/acomodacoes/a%20b");
  });
});

describe("codeFromAddress", () => {
  it("desfaz o que o suitePage codificou", () => {
    expect(codeFromAddress("a%20b")).toBe("a b");
    expect(codeFromAddress(encodeURIComponent("suíte-falésia"))).toBe("suíte-falésia");
  });

  it("devolve o texto como veio quando o endereço está quebrado, sem lançar erro", () => {
    expect(codeFromAddress("%E0%A4%A")).toBe("%E0%A4%A");
    expect(codeFromAddress("%")).toBe("%");
  });
});

describe("pageLabel", () => {
  it("dá o nome de cada página, para a cortina dizer \"Indo para …\"", () => {
    expect(pageLabel("/")).toBe("O hotel");
    expect(pageLabel(PAGES.accommodations)).toBe("Acomodações");
    expect(pageLabel(PAGES.myBookings)).toBe("Minhas reservas");
    expect(pageLabel(PAGES.accountData)).toBe("Dados da conta");
    expect(pageLabel(PAGES.resetPassword)).toBe("Nova senha");
    expect(pageLabel(PAGES.pix)).toBe("Pagamento");
    expect(pageLabel(PAGES.confirmEmail)).toBe("Novo e-mail");
  });

  it("olha só o caminho: o #hash e a ?busca não mudam o nome", () => {
    expect(pageLabel("/#tv")).toBe("O hotel");
    expect(pageLabel("/acomodacoes#villa-enseada")).toBe("Acomodações");
    expect(pageLabel("/minhas-reservas?x=1#tv")).toBe("Minhas reservas");
  });

  it("a página de uma suíte, sem o nome em mãos, fica com o de Acomodações", () => {
    expect(pageLabel(suitePage("villa-enseada"))).toBe("Acomodações");
  });
});
