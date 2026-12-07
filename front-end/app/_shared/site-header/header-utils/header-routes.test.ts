import { describe, expect, it } from "vitest";
import { bookingStep, getHeaderVersion, showsAccount } from "./header-routes";

describe("getHeaderVersion", () => {
  it.each([
    ["/", "landing"],
    ["/rota-que-nao-existe", "landing"],
    ["/acomodacoes", "booking"],
    ["/acomodacoes/villa-enseada", "booking"],
    ["/minhas-reservas", "account"],
    ["/minhas-reservas/", "account"],
    ["/pagamentos", "landing"],
    ["/dados-da-conta", "account"],
    ["/redefinir-senha", "brand"],
    ["/pix", "brand"],
    ["/confirmar-email", "brand"],
  ])("%s usa o header %s", (pathname, version) => {
    expect(getHeaderVersion(pathname)).toBe(version);
  });
});

describe("showsAccount", () => {
  it.each([
    ["/", true],
    ["/minhas-reservas", true],
    ["/dados-da-conta", true],
    ["/acomodacoes", true],
    ["/acomodacoes/villa-enseada", true],
    ["/redefinir-senha", false],
    ["/pix", false],
    ["/confirmar-email", false],
    ["/rota-que-nao-existe", false],
  ])("conta em %s: %s", (pathname, shown) => {
    expect(showsAccount(pathname)).toBe(shown);
  });
});

describe("bookingStep", () => {
  it("na lista, a etapa é a das acomodações", () => {
    expect(bookingStep("/acomodacoes")).toEqual({ step: "list" });
    expect(bookingStep("/acomodacoes/")).toEqual({ step: "list" });
  });

  it("na página de uma suíte, traz o código dela, já decodificado", () => {
    expect(bookingStep("/acomodacoes/villa-enseada")).toEqual({ step: "suite", code: "villa-enseada" });
    expect(bookingStep("/acomodacoes/a%20b")).toEqual({ step: "suite", code: "a b" });
  });
});
