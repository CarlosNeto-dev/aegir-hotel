import { client } from "../core/client";
import type { components } from "../core/schema";

/*
 * O usuário como a API devolve em GET /api/auth/me. Só esta camada fala a
 * língua da API (nome, perfil); o AuthProvider converte para o Guest da tela.
 */
export type SessionUser = components["schemas"]["Usuario"];

export type LoginResult = { ok: true } | { ok: false; message: string };

const LOGIN_FALLBACK = "Não foi possível entrar agora. Tente de novo.";
const OFFLINE_MESSAGE = "Sem conexão com o servidor. Tente de novo.";

export function requestPasswordReset(email: string) {
  return client.POST("/api/auth/forgot-password", {
    body: { email: email.trim() },
  });
}

export function resetPassword(token: string, senha: string) {
  return client.POST("/api/auth/reset-password", {
    body: { token, senha },
  });
}

/*
 * Entrar. A API responde 204 sem corpo e grava a sessão nos cookies HttpOnly,
 * que o navegador guarda sozinho. No 401 a frase vem da própria API ("E-mail
 * ou senha inválidos."), que de propósito não diz qual campo está errado.
 */
export async function login(email: string, senha: string): Promise<LoginResult> {
  try {
    const { error, response } = await client.POST("/api/auth/login", {
      body: { email: email.trim(), senha },
    });

    if (response.status === 204) return { ok: true };

    if (response.status === 401 && typeof error?.detail === "string") {
      return { ok: false, message: error.detail };
    }

    return { ok: false, message: LOGIN_FALLBACK };
  } catch {
    return { ok: false, message: OFFLINE_MESSAGE };
  }
}

/*
 * Quem está na sessão. A API devolve a sessão inteira ({ usuario, emitida_em,
 * expira_em }); a tela só precisa do usuário. Sem cookie válido a resposta é
 * 401, e isso não é um erro: a pessoa é só visitante. Sem rede também vira
 * visitante, para o site nunca travar esperando a API.
 */
export async function fetchSessionUser(): Promise<SessionUser | null> {
  try {
    const { data } = await client.GET("/api/auth/me");
    return data?.usuario ?? null;
  } catch {
    return null;
  }
}

/*
 * Sair. A API apaga os cookies da sessão. Mesmo que a rede falhe, a tela
 * volta para visitante: deixar alguém "preso" logado seria pior.
 */
export async function logout(): Promise<void> {
  try {
    await client.POST("/api/auth/logout");
  } catch {
    // Sem rede: a sessão expira sozinha no servidor.
  }
}
