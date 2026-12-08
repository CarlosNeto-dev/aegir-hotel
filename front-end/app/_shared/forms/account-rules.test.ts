import { describe, expect, it } from "vitest";
import { checkPassword, passwordChecks, signUpErrors, signUpFieldError } from "./account-rules";

describe("passwordChecks", () => {
  it("lista o tamanho e as quatro partes, na ordem da frase da regra", () => {
    expect(passwordChecks("").map((check) => check.label)).toEqual([
      "De 8 a 128 caracteres",
      "Uma letra maiúscula",
      "Uma letra minúscula",
      "Um número",
      "Um símbolo (como ! ou #)",
    ]);
  });

  it("marca o que a senha já cumpre", () => {
    const done = Object.fromEntries(passwordChecks("Milos2026").map((check) => [check.id, check.ok]));

    expect(done).toEqual({ length: true, upper: true, lower: true, digit: true, symbol: false });
  });

  it("acima de 128 caracteres o tamanho deixa de valer", () => {
    expect(passwordChecks(`Aa1!${"a".repeat(125)}`)[0].ok).toBe(false);
  });

  it.each(["", "abc", "Senha123", "senha#123", "Égua_2026", "Senha#123", `Aa1!${"a".repeat(125)}`, "Aa1 aaaa"])(
    "tudo cumprido é o mesmo que checkPassword aceitar (%s)",
    (value) => {
      expect(passwordChecks(value).every((check) => check.ok)).toBe(checkPassword(value) === null);
    },
  );
});

const VALID = { name: "Ana Lima", email: "ana@exemplo.com", password: "Senha#123" };

describe("signUpFieldError: nome", () => {
  it("aceita de 3 a 125 caracteres sem contar os espaços das pontas", () => {
    expect(signUpFieldError("name", "  Ana  ")).toBeNull();
    expect(signUpFieldError("name", "a".repeat(125))).toBeNull();
  });

  it("recusa vazio, curto e longo", () => {
    expect(signUpFieldError("name", "   ")).toBe("Informe o seu nome.");
    expect(signUpFieldError("name", " An ")).toBe("O nome precisa ter pelo menos 3 caracteres.");
    expect(signUpFieldError("name", "a".repeat(126))).toBe(
      "O nome pode ter no máximo 125 caracteres.",
    );
  });
});

describe("signUpFieldError: e-mail", () => {
  it("aceita um e-mail com espaços nas pontas", () => {
    expect(signUpFieldError("email", " ana@exemplo.com ")).toBeNull();
  });

  it("recusa vazio e sem formato", () => {
    expect(signUpFieldError("email", "")).toBe("Informe o e-mail.");
    expect(signUpFieldError("email", "ana@exemplo")).toBe(
      "Digite um e-mail válido, como voce@email.com.",
    );
    expect(signUpFieldError("email", "ana exemplo.com")).toBe(
      "Digite um e-mail válido, como voce@email.com.",
    );
  });
});

describe("signUpFieldError: senha", () => {
  it("aceita maiúscula, minúscula, número e símbolo com 8 a 128 caracteres", () => {
    expect(signUpFieldError("password", "Senha#123")).toBeNull();
    expect(signUpFieldError("password", `Aa1!${"a".repeat(124)}`)).toBeNull();
    expect(signUpFieldError("password", "Égua_2026")).toBeNull();
  });

  it("diz tudo o que falta de uma vez", () => {
    expect(signUpFieldError("password", "senhalonga")).toBe(
      "Falta na senha: uma letra maiúscula, um número e um símbolo.",
    );
    expect(signUpFieldError("password", "Senha123")).toBe("Falta na senha: um símbolo.");
  });

  it("junta o tamanho e o que falta quando a senha é curta", () => {
    expect(signUpFieldError("password", "Aa1!")).toBe(
      "A senha precisa ter pelo menos 8 caracteres.",
    );
    expect(signUpFieldError("password", "abc")).toBe(
      "A senha precisa ter pelo menos 8 caracteres e uma letra maiúscula, um número e um símbolo.",
    );
  });

  it("não conta espaço como símbolo", () => {
    expect(signUpFieldError("password", "Senha 123")).toBe("Falta na senha: um símbolo.");
  });

  it("recusa vazio e mais de 128 caracteres", () => {
    expect(signUpFieldError("password", "")).toBe("Crie uma senha.");
    expect(signUpFieldError("password", `Aa1!${"a".repeat(125)}`)).toBe(
      "A senha pode ter no máximo 128 caracteres.",
    );
  });

  it("conta um emoji como um caractere, como a API", () => {
    expect(signUpFieldError("password", "Aa1😀😀😀😀😀")).toBeNull();
  });
});

describe("signUpErrors", () => {
  it("devolve um objeto vazio quando tudo está certo", () => {
    expect(signUpErrors(VALID)).toEqual({});
  });

  it("devolve um erro por campo errado", () => {
    expect(signUpErrors({ ...VALID, name: "", password: "Senha123" })).toEqual({
      name: "Informe o seu nome.",
      password: "Falta na senha: um símbolo.",
    });
  });
});

describe("checkPassword", () => {
  it("é a mesma regra da senha do cadastro", () => {
    expect(checkPassword("Senha#123")).toBeNull();
    expect(checkPassword("senhalonga")).toBe(signUpFieldError("password", "senhalonga"));
  });

  it("aceita um algarismo em outra forma, como o Python", () => {
    expect(checkPassword("Senha#²ab")).toBeNull();
    expect(checkPassword("Senha#１ab")).toBeNull();
  });
});
