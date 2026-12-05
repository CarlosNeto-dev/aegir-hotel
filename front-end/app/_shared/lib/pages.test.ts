import { describe, expect, it } from "vitest";
import { CTA, PAGES } from "./pages";

describe("PAGES", () => {
  it("aponta para as pastas de rota do app", () => {
    expect(PAGES).toEqual({
      accommodations: "/acomodacoes",
      myBookings: "/minhas-reservas",
      payments: "/pagamentos",
      resetPassword: "/redefinir-senha",
    });
  });
});

describe("CTA", () => {
  it("leva o Reservar à página das acomodações, não a uma âncora", () => {
    expect(CTA.href).toBe(PAGES.accommodations);
  });
});
