import { client } from "@/app/_shared/lib/api/core/client";
import type { components } from "@/app/_shared/lib/api/core/schema";

type ApiAppearance = components["schemas"]["Aparencia"];

type ApiImage = components["schemas"]["ImagemPronta"] | components["schemas"]["ImagemEnviada"];

/* As duas imagens da aparência, com os nomes da tela. */
export type ImageKind = "avatar" | "cover";

/*
 * Uma imagem escolhida: uma das prontas do Aegir (pelo código) ou uma
 * enviada pela pessoa. A enviada não vem no JSON; só o instante do envio,
 * e os bytes são lidos na rota da própria imagem (fetchImage).
 */
export type ChosenImage = { preset: string } | { uploadedAt: string };

/* A aparência no formato da tela. null quer dizer "vale o padrão do site". */
export type Appearance = {
  avatar: ChosenImage | null;
  cover: ChosenImage | null;
  phrase: string;
};

/*
 * O que muda num PATCH. Um campo ausente fica como está; null volta ao
 * padrão (e apaga a imagem enviada daquele tipo, ou a frase).
 */
export type AppearanceChange = {
  avatar?: string | null;
  cover?: string | null;
  phrase?: string | null;
};

/*
 * Os resultados já lidos: a tela só sabe se deu certo, nunca o status HTTP.
 * A troca não devolve a aparência; quem chamou já sabe o que mudou.
 */
export type AppearanceResult = { ok: true; appearance: Appearance } | { ok: false };

export type ChangeResult = { ok: true } | { ok: false };

/*
 * Por que o envio de uma imagem falhou. A tela escolhe a frase; aqui só se
 * traduz o status: 413 grande demais, 415 formato recusado, 422 arquivo que
 * o servidor não conseguiu abrir.
 */
export type ImageFailure = "too-large" | "unsupported" | "unreadable" | "failed";

export type ImageResult = { ok: true } | { ok: false; failure: ImageFailure };

const IMAGE_PATHS = {
  avatar: "/api/aparencia/avatar",
  cover: "/api/aparencia/capa",
} as const;

const IMAGE_FAILURES: Partial<Record<number, ImageFailure>> = {
  413: "too-large",
  415: "unsupported",
  422: "unreadable",
};

/*
 * Uma imagem da API para a tela: pronta, enviada ou nenhuma. As duas formas
 * não têm um campo em comum; a chave presente (`codigo`) diz qual é qual.
 */
function toChosenImage(api: ApiImage | null): ChosenImage | null {
  if (api === null) return null;
  if ("codigo" in api) return { preset: api.codigo };
  return { uploadedAt: api.enviada_em };
}

/* A fronteira com a API: nomes em português lá, em inglês na tela. */
export function toAppearance(api: ApiAppearance): Appearance {
  return {
    avatar: toChosenImage(api.avatar),
    cover: toChosenImage(api.capa),
    phrase: api.frase ?? "",
  };
}

/*
 * O corpo do PATCH com só os campos que a tela mandou. Um campo ausente e um
 * null dizem coisas diferentes para a API, então undefined nunca vira null.
 */
function toPatchBody(change: AppearanceChange): components["schemas"]["AlteracaoAparencia"] {
  const body: components["schemas"]["AlteracaoAparencia"] = {};
  if (change.avatar !== undefined) body.avatar = change.avatar;
  if (change.cover !== undefined) body.capa = change.cover;
  if (change.phrase !== undefined) body.frase = change.phrase;
  return body;
}

/* A aparência de quem entrou. Qualquer falha (rede, sessão, servidor) vira ok: false. */
export async function fetchAppearance(): Promise<AppearanceResult> {
  try {
    const { data } = await client.GET("/api/aparencia");
    return data ? { ok: true, appearance: toAppearance(data) } : { ok: false };
  } catch {
    return { ok: false };
  }
}

/* Troca a foto, a capa (por uma pronta ou pelo padrão) ou a frase. */
export async function changeAppearance(change: AppearanceChange): Promise<ChangeResult> {
  try {
    const { response } = await client.PATCH("/api/aparencia", { body: toPatchBody(change) });
    return response.ok ? { ok: true } : { ok: false };
  } catch {
    return { ok: false };
  }
}

/*
 * Envia a foto como corpo binário (ADR 0023 do back-end), não como JSON nem
 * formulário. O schema descreve o binário como string, por isso o cast: o
 * bodySerializer devolve o próprio Blob, e o Content-Type vai à mão, senão o
 * openapi-fetch mandaria application/json.
 */
export async function sendImage(kind: ImageKind, image: Blob): Promise<ImageResult> {
  try {
    const { response } = await client.PUT(IMAGE_PATHS[kind], {
      body: image as unknown as string,
      bodySerializer: (body) => body,
      headers: { "Content-Type": image.type },
    });
    if (response.ok) return { ok: true };
    return { ok: false, failure: IMAGE_FAILURES[response.status] ?? "failed" };
  } catch {
    return { ok: false, failure: "failed" };
  }
}

/*
 * Os bytes da imagem enviada, em WebP. Passa pelo cliente (e não por um
 * <img src="/api/...">) para o 401 do token vencido renovar a sessão antes.
 */
export async function fetchImage(kind: ImageKind): Promise<Blob | null> {
  try {
    const { data, response } = await client.GET(IMAGE_PATHS[kind], { parseAs: "blob" });
    return response.ok && data ? data : null;
  } catch {
    return null;
  }
}
