import { describe, expect, it } from "vitest";
import { getHeaderVersion, showsAccount } from "./header-routes";

describe("getHeaderVersion", () => {
  it.each([
    ["/", "landing"],
    ["/acomodacoes", "landing"],
    ["/rota-que-nao-existe", "landing"],
    ["/minhas-reservas", "account"],
    ["/minhas-reservas/", "account"],
    ["/pagamentos", "account"],
    ["/pagamentos/recibo", "account"],
    ["/redefinir-senha", "brand"],
  ])("%s usa o header %s", (pathname, version) => {
    expect(getHeaderVersion(pathname)).toBe(version);
  });
});

describe("showsAccount", () => {
  it.each([
    ["/", true],
    ["/minhas-reservas", true],
    ["/pagamentos", true],
    ["/acomodacoes", false],
    ["/redefinir-senha", false],
  ])("conta em %s: %s", (pathname, shown) => {
    expect(showsAccount(pathname)).toBe(shown);
  });
});
