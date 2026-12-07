import { describe, expect, it } from "vitest";
import { toGuest } from "./auth-utils";

describe("toGuest", () => {
  it("traz o nome, o e-mail e o instante do cadastro com os nomes da tela", () => {
    expect(
      toGuest({
        id: "0b6f6f0e-0000-4000-8000-000000000001",
        nome: "Ana Lima",
        email: "ana@exemplo.com",
        criado_em: "2025-03-10T12:00:00Z",
        atualizado_em: "2026-12-01T10:00:00Z",
      }),
    ).toEqual({ name: "Ana Lima", email: "ana@exemplo.com", createdAt: "2025-03-10T12:00:00Z" });
  });
});
