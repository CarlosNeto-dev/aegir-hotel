import { client } from "../core/client";
import type { components } from "../core/schema";

/*
 * O usuário como a API devolve em GET /api/auth/me. Só esta camada fala a
 * língua da API (nome, perfil); o AuthProvider converte para o Guest da tela.
 */
export type SessionUser = components["schemas"]["Usuario"];

/*
 * Os campos dos formulários da conta com os nomes da tela (a API diz nome,
 * email, senha). Assim o erro da API e o da checagem local caem no mesmo campo.
 */
export type FormField = "name" | "email" | "password";

/*
 * Os erros já no campo certo. "form" guarda o que não pertence a nenhum
 * campo (rede, servidor, um loc que a tela não conhece).
 */
export type FieldErrors = Partial<Record<FormField | "form", string>>;

/*
 * Cada chamada devolve o resultado já interpretado: a tela só precisa saber
 * se deu certo e, se não, o que mostrar. O status HTTP fica aqui dentro.
 */
/* credentials diz que a API recusou a combinação de e-mail e senha (401), e não a rede ou o servidor. */
export type LoginResult = { ok: true } | { ok: false; message: string; credentials: boolean };

export type RegisterResult = { ok: true } | { ok: false; errors: FieldErrors };

export type PasswordResetRequestResult = { ok: true } | { ok: false; message: string };

/*
 * Na troca de senha, o token recusado (400) não é uma frase num campo: a
 * tela troca de estado e oferece pedir outro e-mail.
 */
export type PasswordResetResult =
  | { ok: true }
  | { ok: false; tokenRejected: true }
  | { ok: false; tokenRejected: false; errors: FieldErrors };

type ValidationDetail = components["schemas"]["ValidationErrorDetail"];

const LOGIN_FALLBACK = "Não foi possível entrar agora. Tente de novo.";

const REGISTER_FALLBACK = "Não foi possível criar a conta agora. Tente de novo.";

const RESET_REQUEST_FALLBACK = "Não foi possível pedir o link agora. Tente de novo.";

const RESET_FALLBACK = "Não foi possível trocar a senha agora. Tente de novo.";

const EMAIL_TAKEN = "E-mail já cadastrado.";

const OFFLINE_MESSAGE = "Sem conexão com o servidor. Tente de novo.";

/* O último item de loc é o campo do corpo (ex.: ["body", "senha"]). */
const API_FIELDS: Record<string, FormField> = {
  nome: "name",
  email: "email",
  senha: "password",
};

/*
 * O 422 de qualquer rota de conta, num lugar só: cada msg vai para o campo
 * do último item de loc, e duas mensagens no mesmo campo aparecem juntas.
 * O que a tela não conhece (um loc novo, ou o detail em texto) vai para
 * `fallback`, para nenhuma recusa da API sumir sem aviso.
 */
function fieldErrors(
  detail: string | readonly ValidationDetail[],
  fallback: FormField | "form",
): FieldErrors {
  if (typeof detail === "string") return { [fallback]: detail };

  const errors: FieldErrors = {};

  for (const { loc, msg } of detail) {
    const field = API_FIELDS[String(loc[loc.length - 1])] ?? fallback;
    errors[field] = errors[field] ? `${errors[field]} ${msg}` : msg;
  }

  return errors;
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
      return { ok: false, message: error.detail, credentials: true };
    }

    return { ok: false, message: LOGIN_FALLBACK, credentials: false };
  } catch {
    return { ok: false, message: OFFLINE_MESSAGE, credentials: false };
  }
}

/*
 * Criar conta. O 201 devolve o usuário, mas não abre sessão: a pessoa entra
 * depois, pelo login. O nome e o e-mail vão sem espaços nas pontas, que a API
 * também não conta.
 */
export async function register(
  nome: string,
  email: string,
  senha: string,
): Promise<RegisterResult> {
  try {
    const { error, response } = await client.POST("/api/auth/register", {
      body: { nome: nome.trim(), email: email.trim(), senha },
    });

    if (response.status === 201) return { ok: true };

    if (response.status === 409) return { ok: false, errors: { email: EMAIL_TAKEN } };

    if (response.status === 422 && error?.detail) {
      return { ok: false, errors: fieldErrors(error.detail, "form") };
    }

    return { ok: false, errors: { form: REGISTER_FALLBACK } };
  } catch {
    return { ok: false, errors: { form: OFFLINE_MESSAGE } };
  }
}

/*
 * Pedir o link de troca de senha. A API responde 204 até para um e-mail que
 * não existe, de propósito: a tela não pode revelar quem tem conta.
 */
export async function requestPasswordReset(email: string): Promise<PasswordResetRequestResult> {
  try {
    const { error, response } = await client.POST("/api/auth/forgot-password", {
      body: { email: email.trim() },
    });

    if (response.status === 204) return { ok: true };

    if (response.status === 422 && error?.detail) {
      const message = Object.values(fieldErrors(error.detail, "email")).join(" ");
      return { ok: false, message: message || RESET_REQUEST_FALLBACK };
    }

    return { ok: false, message: RESET_REQUEST_FALLBACK };
  } catch {
    return { ok: false, message: OFFLINE_MESSAGE };
  }
}

/*
 * Trocar a senha com o token do link. O 400 é o token inválido ou vencido;
 * no 422 a recusa da API vai para o campo da senha, e o token continua
 * valendo para a pessoa corrigir e tentar de novo.
 */
export async function resetPassword(token: string, senha: string): Promise<PasswordResetResult> {
  try {
    const { error, response } = await client.POST("/api/auth/reset-password", {
      body: { token, senha },
    });

    if (response.status === 204) return { ok: true };

    if (response.status === 400) return { ok: false, tokenRejected: true };

    if (response.status === 422 && error?.detail) {
      return { ok: false, tokenRejected: false, errors: fieldErrors(error.detail, "password") };
    }

    return { ok: false, tokenRejected: false, errors: { form: RESET_FALLBACK } };
  } catch {
    return { ok: false, tokenRejected: false, errors: { form: OFFLINE_MESSAGE } };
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
