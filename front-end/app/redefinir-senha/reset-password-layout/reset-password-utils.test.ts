import { describe, expect, it } from "vitest";
import {
  readRecoveryToken,
  validateStrongPassword,
} from "./reset-password-utils";

describe("readRecoveryToken", () => {
  it("lê o token do fragmento e decodifica o valor", () => {
    expect(readRecoveryToken("#token=token%2Dteste&next=1")).toBe(
      "token-teste",
    );
  });

  it("devolve null quando o fragmento não contém token", () => {
    expect(readRecoveryToken("#secao")).toBeNull();
    expect(readRecoveryToken("#token=")).toBeNull();
  });
});

describe("validateStrongPassword", () => {
  it("aceita uma senha que atende a todos os requisitos", () => {
    expect(validateStrongPassword("Senha-forte1")).toBeNull();
  });

  it("rejeita senhas fora do intervalo permitido", () => {
    expect(validateStrongPassword("Ab1!")).toBe(
      "A senha deve conter pelo menos 8 caracteres.",
    );
    expect(validateStrongPassword(`A1!${"a".repeat(126)}`)).toBe(
      "A senha deve conter no máximo 128 caracteres.",
    );
  });

  it("informa as categorias que faltam", () => {
    expect(validateStrongPassword("senha123")).toBe(
      "A senha deve conter ao menos uma letra maiúscula e um símbolo.",
    );
  });
});
