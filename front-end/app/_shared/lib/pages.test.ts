import { describe, expect, it } from "vitest";
import { CTA, PAGES, codeFromAddress, suitePage } from "./pages";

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
