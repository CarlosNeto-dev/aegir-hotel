import { client } from "../core/client";
import type { components } from "../core/schema";

/*
 * O usuário como a API devolve em GET /api/auth/me. Só esta camada fala a
 * língua da API (nome); o AuthProvider converte para o Guest da tela.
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
 * No login, credentials diz que a API recusou a combinação de e-mail e senha
 * (401), e não a rede ou o servidor.
 */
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

/*
 * Os dois campos da troca de senha de quem está logado (/dados-da-conta).
 * Ficam fora de FormField porque o cadastro não tem senha atual.
 */
export type PasswordChangeField = "currentPassword" | "newPassword";

export type PasswordChangeErrors = Partial<Record<PasswordChangeField | "form", string>>;

/*
 * Na página Dados da conta, sessionEnded diz que a API recusou a sessão
 * (401) mesmo depois da renovação: não é erro de um campo, a pessoa precisa
 * entrar de novo. No nome, o 200 traz o usuário já com o nome novo.
 */
export type ChangeNameResult =
  | { ok: true; user: SessionUser }
  | { ok: false; sessionEnded: boolean; errors: FieldErrors };

export type ChangePasswordResult =
  | { ok: true }
  | { ok: false; sessionEnded: boolean; errors: PasswordChangeErrors };

/*
 * Os dois campos do pedido de troca de e-mail (/dados-da-conta): o novo
 * endereço e a senha atual, que confirma que é a própria pessoa.
 */
export type EmailChangeField = "email" | "currentPassword";

export type EmailChangeErrors = Partial<Record<EmailChangeField | "form", string>>;

export type RequestEmailChangeResult =
  | { ok: true }
  | { ok: false; sessionEnded: boolean; errors: EmailChangeErrors };

/*
 * A confirmação pelo link (/confirmar-email) não tem campo: a tela troca de
 * estado. "invalid" é o link inválido ou vencido (400), "taken" o endereço
 * que outra conta pegou enquanto isso (409; o link continua valendo) e
 * "failed" a rede ou o servidor (dá para tentar de novo).
 */
export type ConfirmEmailResult =
  | { ok: true }
  | { ok: false; reason: "invalid" }
  | { ok: false; reason: "taken" | "failed"; message: string };

/*
 * A exclusão da conta (/dados-da-conta, cartão 04) só tem a senha atual.
 * blocked é o 409: há uma reserva paga por vir, e a frase da API (que diz
 * qual e como liberar) vai no formulário como veio.
 */
export type DeleteAccountErrors = Partial<Record<"currentPassword" | "form", string>>;

export type DeleteAccountResult =
  | { ok: true }
  | { ok: false; sessionEnded: boolean; blocked: boolean; errors: DeleteAccountErrors };

type ValidationDetail = components["schemas"]["ValidationErrorDetail"];

const LOGIN_FALLBACK = "Não foi possível entrar agora. Tente de novo.";

const REGISTER_FALLBACK = "Não foi possível criar a conta agora. Tente de novo.";

const RESET_REQUEST_FALLBACK = "Não foi possível pedir o link agora. Tente de novo.";

/* A troca pelo link e a troca logada dizem o mesmo quando o servidor falha. */
const PASSWORD_FALLBACK = "Não foi possível trocar a senha agora. Tente de novo.";

const NAME_FALLBACK = "Não foi possível salvar o nome agora. Tente de novo.";

const EMAIL_CHANGE_FALLBACK = "Não foi possível pedir a troca do e-mail agora. Tente de novo.";

const CONFIRM_EMAIL_FALLBACK = "Não foi possível confirmar o e-mail agora. Tente de novo.";

/* O 403 da troca logada, se a API não mandar a frase dela no detail. */
const WRONG_PASSWORD = "Senha atual incorreta.";

const SESSION_ENDED = "Sua sessão terminou. Entre de novo para salvar.";

const SESSION_ENDED_DELETE = "Sua sessão terminou. Entre de novo para excluir a conta.";

const DELETE_ACCOUNT_FALLBACK = "Não foi possível excluir a conta agora. Tente de novo.";

/* O 409 da exclusão, se a API não mandar a frase dela (que cita a reserva). */
const PAID_BOOKING_AHEAD = "Há uma reserva paga por vir. Cancele-a antes de excluir a conta.";

const EMAIL_TAKEN = "E-mail já cadastrado.";

const OFFLINE_MESSAGE = "Sem conexão com o servidor. Tente de novo.";

/* O último item de loc é o campo do corpo (ex.: ["body", "senha"]). */
const API_FIELDS: Readonly<Record<string, FormField>> = {
  nome: "name",
  email: "email",
  senha: "password",
};

/* Os campos da troca de senha logada, com os nomes da tela. */
const PASSWORD_CHANGE_FIELDS: Readonly<Record<string, PasswordChangeField>> = {
  senha_atual: "currentPassword",
  senha_nova: "newPassword",
};

/* Os campos do pedido de troca de e-mail, com os nomes da tela. */
const EMAIL_CHANGE_FIELDS: Readonly<Record<string, EmailChangeField>> = {
  email: "email",
  senha_atual: "currentPassword",
};

/* O campo da exclusão da conta, com o nome da tela. */
const DELETE_ACCOUNT_FIELDS: Readonly<Record<string, "currentPassword">> = {
  senha_atual: "currentPassword",
};

/*
 * O 422 de qualquer rota de conta, num lugar só: cada msg vai para o campo
 * do último item de loc (pela tabela `fields` daquela rota), e duas
 * mensagens no mesmo campo aparecem juntas. O que a tela não conhece (um
 * loc novo, ou o detail em texto) vai para `fallback`, para nenhuma recusa
 * da API sumir sem aviso.
 */
function fieldErrors<F extends string>(
  detail: string | readonly ValidationDetail[],
  fallback: F | "form",
  fields: Readonly<Record<string, F>>,
): Partial<Record<F | "form", string>> {
  const errors: Partial<Record<F | "form", string>> = {};

  if (typeof detail === "string") {
    errors[fallback] = detail;
    return errors;
  }

  for (const { loc, msg } of detail) {
    const field = fields[String(loc[loc.length - 1])] ?? fallback;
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
      return { ok: false, errors: fieldErrors(error.detail, "form", API_FIELDS) };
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
      const message = Object.values(fieldErrors(error.detail, "email", API_FIELDS)).join(" ");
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
      return { ok: false, tokenRejected: false, errors: fieldErrors(error.detail, "password", API_FIELDS) };
    }

    return { ok: false, tokenRejected: false, errors: { form: PASSWORD_FALLBACK } };
  } catch {
    return { ok: false, tokenRejected: false, errors: { form: OFFLINE_MESSAGE } };
  }
}

/*
 * Trocar o nome de quem está logado. O 200 devolve o usuário com o nome novo
 * e a API grava cookies novos (a sessão continua). O 401 chega aqui só
 * depois de o refresh também falhar: a sessão acabou. O nome vai sem os
 * espaços das pontas, que a API também não conta.
 */
export async function changeName(nome: string): Promise<ChangeNameResult> {
  try {
    const { data, error, response } = await client.PATCH("/api/auth/me", {
      body: { nome: nome.trim() },
    });

    if (response.status === 200 && data) return { ok: true, user: data };

    if (response.status === 401) {
      return { ok: false, sessionEnded: true, errors: { form: SESSION_ENDED } };
    }

    if (response.status === 422 && error?.detail) {
      return { ok: false, sessionEnded: false, errors: fieldErrors(error.detail, "name", API_FIELDS) };
    }

    return { ok: false, sessionEnded: false, errors: { form: NAME_FALLBACK } };
  } catch {
    return { ok: false, sessionEnded: false, errors: { form: OFFLINE_MESSAGE } };
  }
}

/*
 * Trocar a senha de quem está logado, com a senha atual. O 204 vem com
 * cookies novos: este aparelho continua logado. O 403 é a senha atual
 * errada, um erro daquele campo, e não o fim da sessão (esse é o 401). As
 * senhas vão como foram digitadas: espaço numa senha conta.
 */
export async function changePassword(
  senhaAtual: string,
  senhaNova: string,
): Promise<ChangePasswordResult> {
  try {
    const { error, response } = await client.POST("/api/auth/change-password", {
      body: { senha_atual: senhaAtual, senha_nova: senhaNova },
    });

    if (response.status === 204) return { ok: true };

    if (response.status === 403) {
      const message = typeof error?.detail === "string" ? error.detail : WRONG_PASSWORD;
      return { ok: false, sessionEnded: false, errors: { currentPassword: message } };
    }

    if (response.status === 401) {
      return { ok: false, sessionEnded: true, errors: { form: SESSION_ENDED } };
    }

    if (response.status === 422 && error?.detail) {
      return {
        ok: false,
        sessionEnded: false,
        errors: fieldErrors(error.detail, "form", PASSWORD_CHANGE_FIELDS),
      };
    }

    return { ok: false, sessionEnded: false, errors: { form: PASSWORD_FALLBACK } };
  } catch {
    return { ok: false, sessionEnded: false, errors: { form: OFFLINE_MESSAGE } };
  }
}

/*
 * Pedir a troca do e-mail de quem está logado, com a senha atual. A API
 * manda um link ao novo endereço e só um aviso ao atual; o e-mail só muda
 * quando a pessoa abre o link (confirmEmailChange). Para não revelar quem
 * tem conta, um endereço já cadastrado também recebe 204, só que sem link.
 * O 403 é a senha atual errada (campo dela); o 401, o fim da sessão.
 */
export async function requestEmailChange(
  email: string,
  senhaAtual: string,
): Promise<RequestEmailChangeResult> {
  try {
    const { error, response } = await client.POST("/api/auth/change-email", {
      body: { email: email.trim(), senha_atual: senhaAtual },
    });

    if (response.status === 204) return { ok: true };

    if (response.status === 403) {
      const message = typeof error?.detail === "string" ? error.detail : WRONG_PASSWORD;
      return { ok: false, sessionEnded: false, errors: { currentPassword: message } };
    }

    if (response.status === 401) {
      return { ok: false, sessionEnded: true, errors: { form: SESSION_ENDED } };
    }

    if (response.status === 422 && error?.detail) {
      return {
        ok: false,
        sessionEnded: false,
        errors: fieldErrors(error.detail, "form", EMAIL_CHANGE_FIELDS),
      };
    }

    return { ok: false, sessionEnded: false, errors: { form: EMAIL_CHANGE_FALLBACK } };
  } catch {
    return { ok: false, sessionEnded: false, errors: { form: OFFLINE_MESSAGE } };
  }
}

/*
 * Confirmar o e-mail novo com o token do link. Não precisa de sessão: o
 * link pode ser aberto em outro aparelho. A confirmação não entra nem sai
 * de nenhuma conta; quem já estava logado continua.
 */
export async function confirmEmailChange(token: string): Promise<ConfirmEmailResult> {
  try {
    const { error, response } = await client.POST("/api/auth/confirm-email", {
      body: { token },
    });

    if (response.status === 204) return { ok: true };

    if (response.status === 400) return { ok: false, reason: "invalid" };

    if (response.status === 409) {
      const message = typeof error?.detail === "string" ? error.detail : EMAIL_TAKEN;
      return { ok: false, reason: "taken", message };
    }

    return { ok: false, reason: "failed", message: CONFIRM_EMAIL_FALLBACK };
  } catch {
    return { ok: false, reason: "failed", message: OFFLINE_MESSAGE };
  }
}

/*
 * Excluir a conta com a senha atual. No 204 a API já apagou os cookies da
 * sessão: quem chama só limpa o estado do site. As reservas não pagas são
 * canceladas pela API; uma reserva paga por vir recusa com 409.
 */
export async function deleteAccount(senhaAtual: string): Promise<DeleteAccountResult> {
  const failure = (errors: DeleteAccountErrors, extra?: { sessionEnded?: boolean; blocked?: boolean }) => ({
    ok: false as const,
    sessionEnded: extra?.sessionEnded ?? false,
    blocked: extra?.blocked ?? false,
    errors,
  });

  try {
    const { error, response } = await client.POST("/api/conta/excluir", {
      body: { senha_atual: senhaAtual },
    });

    if (response.status === 204) return { ok: true };

    if (response.status === 403) {
      return failure({ currentPassword: typeof error?.detail === "string" ? error.detail : WRONG_PASSWORD });
    }

    if (response.status === 409) {
      return failure({ form: typeof error?.detail === "string" ? error.detail : PAID_BOOKING_AHEAD }, { blocked: true });
    }

    if (response.status === 401) return failure({ form: SESSION_ENDED_DELETE }, { sessionEnded: true });

    if (response.status === 422 && error?.detail) {
      return failure(fieldErrors(error.detail, "form", DELETE_ACCOUNT_FIELDS));
    }

    return failure({ form: DELETE_ACCOUNT_FALLBACK });
  } catch {
    return failure({ form: OFFLINE_MESSAGE });
  }
}

/*
 * Pedir cookies novos. O /me lê a sessão dos próprios cookies, então depois
 * de o e-mail mudar ele ainda diz o antigo; o refresh emite a sessão de
 * novo com os dados atuais. Uma falha aqui não é um erro da tela: o pior
 * caso é o e-mail antigo aparecer até a próxima renovação.
 */
export async function refreshSession(): Promise<void> {
  try {
    await client.POST("/api/auth/refresh");
  } catch {}
}

/*
 * Quem está na sessão. A API devolve a sessão inteira ({ usuario, emitida_em,
 * expira_em }); a tela só precisa do usuário. Sem cookie válido a resposta é
 * 401, e isso não é um erro: a pessoa é só visitante (null).
 *
 * Sem rede, sem resposta a tempo ou com a API fora do ar (5xx), a promessa
 * rejeita: aí ninguém disse que a pessoa saiu, só não deu para perguntar.
 * Tratar os dois casos como null fazia o site apagar a marca da sessão e
 * esquecer, para sempre, quem recarregou a página com a API caída.
 */
export async function fetchSessionUser(): Promise<SessionUser | null> {
  const { data, response } = await client.GET("/api/auth/me");
  if (response.status === 401) return null;
  if (!data) throw new Error(`A sessão não pôde ser lida (HTTP ${response.status}).`);
  return data.usuario;
}

/*
 * Sair. A API apaga os cookies da sessão. Mesmo que a rede falhe, a tela
 * volta para visitante: deixar alguém "preso" logado seria pior. Sem rede,
 * a sessão expira sozinha no servidor.
 */
export async function logout(): Promise<void> {
  try {
    await client.POST("/api/auth/logout");
  } catch {}
}
