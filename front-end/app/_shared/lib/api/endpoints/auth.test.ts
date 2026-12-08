import { afterEach, describe, expect, it, vi } from "vitest";

const { get, post, patch } = vi.hoisted(() => ({ get: vi.fn(), post: vi.fn(), patch: vi.fn() }));

vi.mock("@/app/_shared/lib/api/core/client", () => ({
  client: { GET: get, POST: post, PATCH: patch },
}));

import {
  changeName,
  changePassword,
  confirmEmailChange,
  deleteAccount,
  fetchSessionUser,
  login,
  logout,
  refreshSession,
  register,
  requestEmailChange,
  requestPasswordReset,
  resetPassword,
} from "./auth";

const USER = {
  id: "0b6f6f0e-0000-4000-8000-000000000001",
  nome: "Ana Lima",
  email: "ana@exemplo.com",
  criado_em: "2026-12-01T10:00:00Z",
  atualizado_em: "2026-12-01T10:00:00Z",
} as const;

afterEach(() => {
  get.mockReset();
  post.mockReset();
  patch.mockReset();
});

describe("requestPasswordReset", () => {
  it("envia o e-mail sem espaços nas extremidades e dá certo com 204", async () => {
    post.mockResolvedValue({ response: { status: 204 } });

    expect(await requestPasswordReset(" teste@example.com ")).toEqual({ ok: true });
    expect(post).toHaveBeenCalledWith("/api/auth/forgot-password", {
      body: { email: "teste@example.com" },
    });
  });

  it("mostra as mensagens do 422", async () => {
    post.mockResolvedValue({
      response: { status: 422 },
      error: { detail: [{ loc: ["body", "email"], type: "value_error", msg: "E-mail inválido." }] },
    });

    expect(await requestPasswordReset("ana")).toEqual({ ok: false, message: "E-mail inválido." });
  });

  it("usa uma frase própria em outros erros", async () => {
    post.mockResolvedValue({ response: { status: 500 }, error: { detail: "Erro interno." } });

    expect(await requestPasswordReset("ana@exemplo.com")).toEqual({
      ok: false,
      message: "Não foi possível pedir o link agora. Tente de novo.",
    });
  });

  it("avisa quando a rede falha", async () => {
    post.mockRejectedValue(new TypeError("Failed to fetch"));

    expect(await requestPasswordReset("ana@exemplo.com")).toEqual({
      ok: false,
      message: "Sem conexão com o servidor. Tente de novo.",
    });
  });
});

describe("resetPassword", () => {
  it("envia token e senha e dá certo com 204", async () => {
    post.mockResolvedValue({ response: { status: 204 } });

    expect(await resetPassword("token-teste", "SenhaForte1!")).toEqual({ ok: true });
    expect(post).toHaveBeenCalledWith("/api/auth/reset-password", {
      body: { token: "token-teste", senha: "SenhaForte1!" },
    });
  });

  it("marca o token recusado no 400", async () => {
    post.mockResolvedValue({ response: { status: 400 }, error: { detail: "Token inválido." } });

    expect(await resetPassword("velho", "SenhaForte1!")).toEqual({ ok: false, tokenRejected: true });
  });

  it("põe o 422 no campo da senha, mesmo quando vem em texto", async () => {
    post.mockResolvedValue({ response: { status: 422 }, error: { detail: "Senha fraca." } });

    expect(await resetPassword("token-teste", "senha")).toEqual({
      ok: false,
      tokenRejected: false,
      errors: { password: "Senha fraca." },
    });
  });

  it("avisa quando a rede falha", async () => {
    post.mockRejectedValue(new TypeError("Failed to fetch"));

    expect(await resetPassword("token-teste", "SenhaForte1!")).toEqual({
      ok: false,
      tokenRejected: false,
      errors: { form: "Sem conexão com o servidor. Tente de novo." },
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
      credentials: true,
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
      credentials: false,
    });
  });

  it("avisa quando a rede falha", async () => {
    post.mockRejectedValue(new TypeError("Failed to fetch"));

    expect(await login("ana@exemplo.com", "Senha#123")).toEqual({
      ok: false,
      message: "Sem conexão com o servidor. Tente de novo.",
      credentials: false,
    });
  });
});

describe("register", () => {
  it("envia nome e e-mail sem espaços nas pontas e a senha como está", async () => {
    post.mockResolvedValue({ data: USER, response: { status: 201 } });

    await register("  Ana Lima ", " ana@exemplo.com ", " Senha#123");

    expect(post).toHaveBeenCalledWith("/api/auth/register", {
      body: { nome: "Ana Lima", email: "ana@exemplo.com", senha: " Senha#123" },
    });
  });

  it("dá certo com 201", async () => {
    post.mockResolvedValue({ data: USER, response: { status: 201 } });

    expect(await register("Ana Lima", "ana@exemplo.com", "Senha#123")).toEqual({ ok: true });
  });

  it("põe o 409 no campo E-mail", async () => {
    post.mockResolvedValue({
      response: { status: 409 },
      error: { detail: "Email already registered" },
    });

    expect(await register("Ana Lima", "ana@exemplo.com", "Senha#123")).toEqual({
      ok: false,
      errors: { email: "E-mail já cadastrado." },
    });
  });

  it("põe cada msg do 422 no campo do último item de loc", async () => {
    post.mockResolvedValue({
      response: { status: 422 },
      error: {
        detail: [
          { loc: ["body", "senha"], type: "value_error", msg: "Falta um símbolo." },
          { loc: ["body", "senha"], type: "value_error", msg: "Falta um número." },
          { loc: ["body", "nome"], type: "string_too_short", msg: "Nome curto." },
          { loc: ["body"], type: "missing", msg: "Corpo inválido." },
        ],
      },
    });

    expect(await register("An", "ana@exemplo.com", "senha")).toEqual({
      ok: false,
      errors: {
        password: "Falta um símbolo. Falta um número.",
        name: "Nome curto.",
        form: "Corpo inválido.",
      },
    });
  });

  it("usa uma frase própria em outros erros", async () => {
    post.mockResolvedValue({
      response: { status: 500 },
      error: { detail: "Erro interno." },
    });

    expect(await register("Ana Lima", "ana@exemplo.com", "Senha#123")).toEqual({
      ok: false,
      errors: { form: "Não foi possível criar a conta agora. Tente de novo." },
    });
  });

  it("avisa quando a rede falha", async () => {
    post.mockRejectedValue(new TypeError("Failed to fetch"));

    expect(await register("Ana Lima", "ana@exemplo.com", "Senha#123")).toEqual({
      ok: false,
      errors: { form: "Sem conexão com o servidor. Tente de novo." },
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

  it("trata o 401 como visitante: a API disse que não há sessão", async () => {
    get.mockResolvedValue({
      error: { detail: "Não autenticado." },
      response: { status: 401 },
    });

    expect(await fetchSessionUser()).toBeNull();
  });

  it("sem rede, rejeita: não dá para saber se a pessoa saiu", async () => {
    get.mockRejectedValue(new TypeError("Failed to fetch"));

    await expect(fetchSessionUser()).rejects.toThrow();
  });

  it("com a API fora do ar (500), rejeita em vez de dizer visitante", async () => {
    get.mockResolvedValue({ error: "Internal Server Error", response: { status: 500 } });

    await expect(fetchSessionUser()).rejects.toThrow();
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

describe("changeName", () => {
  it("envia o nome sem espaços nas pontas e devolve o usuário do 200", async () => {
    const renamed = { ...USER, nome: "Ana Souza" };
    patch.mockResolvedValue({ data: renamed, response: { status: 200 } });

    expect(await changeName("  Ana Souza ")).toEqual({ ok: true, user: renamed });
    expect(patch).toHaveBeenCalledWith("/api/auth/me", { body: { nome: "Ana Souza" } });
  });

  it("o 401 (já sem renovação) é a sessão encerrada", async () => {
    patch.mockResolvedValue({ response: { status: 401 }, error: { detail: "Autenticação inválida." } });

    expect(await changeName("Ana Souza")).toEqual({
      ok: false,
      sessionEnded: true,
      errors: { form: "Sua sessão terminou. Entre de novo para salvar." },
    });
  });

  it("põe o 422 no campo do nome, mesmo quando vem em texto", async () => {
    patch.mockResolvedValue({
      response: { status: 422 },
      error: { detail: [{ loc: ["body", "nome"], type: "string_too_short", msg: "Nome curto." }] },
    });

    expect(await changeName("An")).toEqual({
      ok: false,
      sessionEnded: false,
      errors: { name: "Nome curto." },
    });

    patch.mockResolvedValue({ response: { status: 422 }, error: { detail: "Nome inválido." } });

    expect(await changeName("An")).toEqual({
      ok: false,
      sessionEnded: false,
      errors: { name: "Nome inválido." },
    });
  });

  it("usa uma frase própria no 415 e em outros erros", async () => {
    patch.mockResolvedValue({ response: { status: 415 }, error: { detail: "O corpo deve usar application/json." } });

    expect(await changeName("Ana Souza")).toEqual({
      ok: false,
      sessionEnded: false,
      errors: { form: "Não foi possível salvar o nome agora. Tente de novo." },
    });
  });

  it("avisa quando a rede falha", async () => {
    patch.mockRejectedValue(new TypeError("Failed to fetch"));

    expect(await changeName("Ana Souza")).toEqual({
      ok: false,
      sessionEnded: false,
      errors: { form: "Sem conexão com o servidor. Tente de novo." },
    });
  });
});

describe("changePassword", () => {
  it("envia as duas senhas como foram digitadas e dá certo com 204", async () => {
    post.mockResolvedValue({ response: { status: 204 } });

    expect(await changePassword(" Antiga#1", "Nova#2026")).toEqual({ ok: true });
    expect(post).toHaveBeenCalledWith("/api/auth/change-password", {
      body: { senha_atual: " Antiga#1", senha_nova: "Nova#2026" },
    });
  });

  it("o 403 é a senha atual errada, no campo dela, sem encerrar a sessão", async () => {
    post.mockResolvedValue({ response: { status: 403 }, error: { detail: "Senha atual incorreta." } });

    expect(await changePassword("errada", "Nova#2026")).toEqual({
      ok: false,
      sessionEnded: false,
      errors: { currentPassword: "Senha atual incorreta." },
    });
  });

  it("o 401 é a sessão encerrada", async () => {
    post.mockResolvedValue({ response: { status: 401 }, error: { detail: "Autenticação inválida." } });

    expect(await changePassword("Antiga#1", "Nova#2026")).toEqual({
      ok: false,
      sessionEnded: true,
      errors: { form: "Sua sessão terminou. Entre de novo para salvar." },
    });
  });

  it("põe cada msg do 422 no campo certo, e o que não conhece no formulário", async () => {
    post.mockResolvedValue({
      response: { status: 422 },
      error: {
        detail: [
          { loc: ["body", "senha_nova"], type: "value_error", msg: "Falta um símbolo." },
          { loc: ["body", "senha_atual"], type: "string_too_short", msg: "Informe a senha atual." },
          { loc: ["body"], type: "missing", msg: "Corpo inválido." },
        ],
      },
    });

    expect(await changePassword("", "Nova2026")).toEqual({
      ok: false,
      sessionEnded: false,
      errors: {
        newPassword: "Falta um símbolo.",
        currentPassword: "Informe a senha atual.",
        form: "Corpo inválido.",
      },
    });
  });

  it("usa uma frase própria em outros erros", async () => {
    post.mockResolvedValue({ response: { status: 500 }, error: { detail: "Erro interno." } });

    expect(await changePassword("Antiga#1", "Nova#2026")).toEqual({
      ok: false,
      sessionEnded: false,
      errors: { form: "Não foi possível trocar a senha agora. Tente de novo." },
    });
  });

  it("avisa quando a rede falha", async () => {
    post.mockRejectedValue(new TypeError("Failed to fetch"));

    expect(await changePassword("Antiga#1", "Nova#2026")).toEqual({
      ok: false,
      sessionEnded: false,
      errors: { form: "Sem conexão com o servidor. Tente de novo." },
    });
  });
});

describe("requestEmailChange", () => {
  it("envia o e-mail sem os espaços das pontas e a senha como foi digitada; 204 dá certo", async () => {
    post.mockResolvedValue({ response: { status: 204 } });

    expect(await requestEmailChange("  nova@exemplo.com ", " Antiga#1")).toEqual({ ok: true });
    expect(post).toHaveBeenCalledWith("/api/auth/change-email", {
      body: { email: "nova@exemplo.com", senha_atual: " Antiga#1" },
    });
  });

  it("o 403 é a senha atual errada, no campo dela, sem encerrar a sessão", async () => {
    post.mockResolvedValue({ response: { status: 403 }, error: { detail: "Senha atual incorreta." } });

    expect(await requestEmailChange("nova@exemplo.com", "errada")).toEqual({
      ok: false,
      sessionEnded: false,
      errors: { currentPassword: "Senha atual incorreta." },
    });
  });

  it("o 401 é a sessão encerrada", async () => {
    post.mockResolvedValue({ response: { status: 401 }, error: { detail: "Autenticação inválida." } });

    expect(await requestEmailChange("nova@exemplo.com", "Antiga#1")).toEqual({
      ok: false,
      sessionEnded: true,
      errors: { form: "Sua sessão terminou. Entre de novo para salvar." },
    });
  });

  it("põe cada msg do 422 no campo certo, e o que não conhece no formulário", async () => {
    post.mockResolvedValue({
      response: { status: 422 },
      error: {
        detail: [
          { loc: ["body", "email"], type: "value_error", msg: "E-mail inválido." },
          { loc: ["body", "senha_atual"], type: "string_too_short", msg: "Informe a senha atual." },
          { loc: ["body"], type: "missing", msg: "Corpo inválido." },
        ],
      },
    });

    expect(await requestEmailChange("nova", "")).toEqual({
      ok: false,
      sessionEnded: false,
      errors: { email: "E-mail inválido.", currentPassword: "Informe a senha atual.", form: "Corpo inválido." },
    });
  });

  it("usa uma frase própria em outros erros", async () => {
    post.mockResolvedValue({ response: { status: 500 }, error: { detail: "Erro interno." } });

    expect(await requestEmailChange("nova@exemplo.com", "Antiga#1")).toEqual({
      ok: false,
      sessionEnded: false,
      errors: { form: "Não foi possível pedir a troca do e-mail agora. Tente de novo." },
    });
  });

  it("avisa quando a rede falha", async () => {
    post.mockRejectedValue(new TypeError("Failed to fetch"));

    expect(await requestEmailChange("nova@exemplo.com", "Antiga#1")).toEqual({
      ok: false,
      sessionEnded: false,
      errors: { form: "Sem conexão com o servidor. Tente de novo." },
    });
  });
});

describe("confirmEmailChange", () => {
  it("envia o token do link e dá certo com 204", async () => {
    post.mockResolvedValue({ response: { status: 204 } });

    expect(await confirmEmailChange("abc.123")).toEqual({ ok: true });
    expect(post).toHaveBeenCalledWith("/api/auth/confirm-email", { body: { token: "abc.123" } });
  });

  it("o 400 é o link inválido ou vencido", async () => {
    post.mockResolvedValue({ response: { status: 400 }, error: { detail: "Token inválido." } });

    expect(await confirmEmailChange("velho")).toEqual({ ok: false, reason: "invalid" });
  });

  it("o 409 é o e-mail que outra conta pegou, com a frase da API", async () => {
    post.mockResolvedValue({ response: { status: 409 }, error: { detail: "E-mail já cadastrado." } });

    expect(await confirmEmailChange("abc.123")).toEqual({
      ok: false,
      reason: "taken",
      message: "E-mail já cadastrado.",
    });
  });

  it("o 409 sem frase usa a do cadastro", async () => {
    post.mockResolvedValue({ response: { status: 409 } });

    expect(await confirmEmailChange("abc.123")).toEqual({
      ok: false,
      reason: "taken",
      message: "E-mail já cadastrado.",
    });
  });

  it("outros erros e a rede caída deixam tentar de novo", async () => {
    post.mockResolvedValue({ response: { status: 500 }, error: { detail: "Erro interno." } });
    expect(await confirmEmailChange("abc.123")).toEqual({
      ok: false,
      reason: "failed",
      message: "Não foi possível confirmar o e-mail agora. Tente de novo.",
    });

    post.mockRejectedValue(new TypeError("Failed to fetch"));
    expect(await confirmEmailChange("abc.123")).toEqual({
      ok: false,
      reason: "failed",
      message: "Sem conexão com o servidor. Tente de novo.",
    });
  });
});

describe("deleteAccount", () => {
  it("envia a senha atual como foi digitada; 204 dá certo", async () => {
    post.mockResolvedValue({ response: { status: 204 } });

    expect(await deleteAccount(" Antiga#1")).toEqual({ ok: true });
    expect(post).toHaveBeenCalledWith("/api/conta/excluir", { body: { senha_atual: " Antiga#1" } });
  });

  it("o 403 é a senha atual errada, no campo dela", async () => {
    post.mockResolvedValue({ response: { status: 403 }, error: { detail: "Senha atual incorreta." } });

    expect(await deleteAccount("errada")).toEqual({
      ok: false,
      sessionEnded: false,
      blocked: false,
      errors: { currentPassword: "Senha atual incorreta." },
    });
  });

  it("o 409 é a reserva paga por vir: a frase da API vem como veio", async () => {
    const detail = "Você tem 1 reserva paga por vir: Suíte Falésia. Cancele-a antes de excluir a conta.";
    post.mockResolvedValue({ response: { status: 409 }, error: { detail } });

    expect(await deleteAccount("Antiga#1")).toEqual({
      ok: false,
      sessionEnded: false,
      blocked: true,
      errors: { form: detail },
    });
  });

  it("o 409 sem frase ainda diz por que não excluiu", async () => {
    post.mockResolvedValue({ response: { status: 409 }, error: {} });

    expect(await deleteAccount("Antiga#1")).toEqual({
      ok: false,
      sessionEnded: false,
      blocked: true,
      errors: { form: "Há uma reserva paga por vir. Cancele-a antes de excluir a conta." },
    });
  });

  it("o 401 é a sessão encerrada", async () => {
    post.mockResolvedValue({ response: { status: 401 }, error: { detail: "Autenticação inválida." } });

    expect(await deleteAccount("Antiga#1")).toEqual({
      ok: false,
      sessionEnded: true,
      blocked: false,
      errors: { form: "Sua sessão terminou. Entre de novo para excluir a conta." },
    });
  });

  it("põe a msg do 422 no campo da senha", async () => {
    post.mockResolvedValue({
      response: { status: 422 },
      error: { detail: [{ loc: ["body", "senha_atual"], type: "string_too_short", msg: "Informe a senha atual." }] },
    });

    expect(await deleteAccount("")).toEqual({
      ok: false,
      sessionEnded: false,
      blocked: false,
      errors: { currentPassword: "Informe a senha atual." },
    });
  });

  it("usa uma frase própria em outros erros e quando a rede falha", async () => {
    post.mockResolvedValue({ response: { status: 500 }, error: { detail: "Erro interno." } });
    expect(await deleteAccount("Antiga#1")).toEqual({
      ok: false,
      sessionEnded: false,
      blocked: false,
      errors: { form: "Não foi possível excluir a conta agora. Tente de novo." },
    });

    post.mockRejectedValue(new TypeError("Failed to fetch"));
    expect(await deleteAccount("Antiga#1")).toEqual({
      ok: false,
      sessionEnded: false,
      blocked: false,
      errors: { form: "Sem conexão com o servidor. Tente de novo." },
    });
  });
});

describe("refreshSession", () => {
  it("pede cookies novos, com os dados atuais do usuário", async () => {
    post.mockResolvedValue({ response: { status: 204 } });

    await refreshSession();
    expect(post).toHaveBeenCalledWith("/api/auth/refresh");
  });

  it("não quebra quando a rede falha", async () => {
    post.mockRejectedValue(new TypeError("Failed to fetch"));

    await expect(refreshSession()).resolves.toBeUndefined();
  });
});
