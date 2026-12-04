import { afterEach, describe, expect, it, vi } from "vitest";

const { get, post } = vi.hoisted(() => ({ get: vi.fn(), post: vi.fn() }));

vi.mock("../core/client", () => ({
  client: { GET: get, POST: post },
}));

import {
  fetchSessionUser,
  login,
  logout,
  requestPasswordReset,
  resetPassword,
} from "./auth";

const USER = {
  id: "0b6f6f0e-0000-4000-8000-000000000001",
  nome: "Ana Lima",
  email: "ana@exemplo.com",
  perfil: "CLIENTE",
  criado_em: "2026-12-01T10:00:00Z",
  atualizado_em: "2026-12-01T10:00:00Z",
} as const;

afterEach(() => {
  get.mockReset();
  post.mockReset();
});

describe("requestPasswordReset", () => {
  it("envia o e-mail sem espaços nas extremidades", async () => {
    post.mockResolvedValue(undefined);

    await requestPasswordReset(" teste@example.com ");

    expect(post).toHaveBeenCalledOnce();
    expect(post).toHaveBeenCalledWith("/api/auth/forgot-password", {
      body: { email: "teste@example.com" },
    });
  });

});

describe("resetPassword", () => {
  it("envia token e senha para redefinição", async () => {
    post.mockResolvedValue(undefined);

    await resetPassword("token-teste", "SenhaForte1!");

    expect(post).toHaveBeenCalledOnce();
    expect(post).toHaveBeenCalledWith("/api/auth/reset-password", {
      body: { token: "token-teste", senha: "SenhaForte1!" },
    });
  });
});

describe("login", () => {
  it("envia o e-mail sem espaços e a senha", async () => {
    post.mockResolvedValue({ response: { status: 204 } });

    await login(" ana@exemplo.com ", "Senha#123");

    expect(post).toHaveBeenCalledWith("/api/auth/login", {
      body: { email: "ana@exemplo.com", senha: "Senha#123" },
    });
  });

  it("dá certo com 204", async () => {
    post.mockResolvedValue({ response: { status: 204 } });

    expect(await login("ana@exemplo.com", "Senha#123")).toEqual({ ok: true });
  });

  it("mostra a frase da API no 401", async () => {
    post.mockResolvedValue({
      response: { status: 401 },
      error: { detail: "E-mail ou senha inválidos." },
    });

    expect(await login("ana@exemplo.com", "errada")).toEqual({
      ok: false,
      message: "E-mail ou senha inválidos.",
    });
  });

  it("usa uma frase própria em outros erros", async () => {
    post.mockResolvedValue({
      response: { status: 422 },
      error: { detail: [{ msg: "field required" }] },
    });

    expect(await login("ana@exemplo.com", "x")).toEqual({
      ok: false,
      message: "Não foi possível entrar agora. Tente de novo.",
    });
  });

  it("avisa quando a rede falha", async () => {
    post.mockRejectedValue(new TypeError("Failed to fetch"));

    expect(await login("ana@exemplo.com", "Senha#123")).toEqual({
      ok: false,
      message: "Sem conexão com o servidor. Tente de novo.",
    });
  });
});

describe("fetchSessionUser", () => {
  it("devolve o usuário da sessão", async () => {
    get.mockResolvedValue({
      data: {
        usuario: USER,
        emitida_em: "2026-12-03T10:00:00Z",
        expira_em: "2026-12-03T10:15:00Z",
      },
      response: { status: 200 },
    });

    expect(await fetchSessionUser()).toEqual(USER);
    expect(get).toHaveBeenCalledWith("/api/auth/me");
  });

  it("trata o 401 como visitante", async () => {
    get.mockResolvedValue({
      error: { detail: "Não autenticado." },
      response: { status: 401 },
    });

    expect(await fetchSessionUser()).toBeNull();
  });

  it("trata a falta de rede como visitante", async () => {
    get.mockRejectedValue(new TypeError("Failed to fetch"));

    expect(await fetchSessionUser()).toBeNull();
  });
});

describe("logout", () => {
  it("chama a API para apagar a sessão", async () => {
    post.mockResolvedValue({ response: { status: 204 } });

    await logout();

    expect(post).toHaveBeenCalledWith("/api/auth/logout");
  });

  it("não quebra quando a rede falha", async () => {
    post.mockRejectedValue(new TypeError("Failed to fetch"));

    await expect(logout()).resolves.toBeUndefined();
  });
});
