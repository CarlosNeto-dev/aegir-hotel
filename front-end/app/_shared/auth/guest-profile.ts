import type {
  Appearance,
  AppearanceChange,
  ChosenImage,
  ImageKind,
} from "@/app/_shared/lib/api/endpoints/appearance";
import {
  isCoverPhotoId,
  isProfileIconId,
  type CoverPhotoId,
  type ProfileIconId,
} from "./profile-catalog";

/*
 * A capa e a foto de perfil têm três formas cada: a padrão, uma escolha da
 * lista do Aegir ou uma foto enviada pela pessoa. A enviada aparece por um
 * endereço blob: criado neste navegador a partir dos bytes da API.
 */
export type CoverChoice =
  | { kind: "auto" }
  | { kind: "photo"; id: CoverPhotoId }
  | { kind: "upload"; src: string };

export type AvatarChoice =
  | { kind: "initials" }
  | { kind: "icon"; id: ProfileIconId }
  | { kind: "upload"; src: string };

/* O perfil que o header e o painel desenham: a frase, a capa e a foto. */
export type GuestProfile = {
  phrase: string;
  cover: CoverChoice;
  avatar: AvatarChoice;
};

/* Uma foto nova, ainda só os bytes: o src nasce quando a loja a recebe. */
export type ImageUpload = { kind: "upload"; image: Blob };

/*
 * O que a tela pode mudar. Uma foto enviada entra como bytes, nunca como um
 * src já pronto: assim nenhum endereço qualquer vira imagem do perfil.
 */
export type ProfileChange = {
  phrase?: string;
  cover?: Exclude<CoverChoice, { kind: "upload" }> | ImageUpload;
  avatar?: Exclude<AvatarChoice, { kind: "upload" }> | ImageUpload;
};

/* O endereço de cada foto enviada já lida, por tipo de imagem. */
export type UploadSources = Partial<Record<ImageKind, string>>;

/* O limite da frase do perfil: cabe em duas linhas curtas, centralizadas (o mesmo da API). */
export const PHRASE_MAX = 80;

/* Quem nunca mexeu no perfil: sem frase, capa automática e as iniciais. */
export const DEFAULT_PROFILE: GuestProfile = {
  phrase: "",
  cover: { kind: "auto" },
  avatar: { kind: "initials" },
};

/* A frase sem espaços repetidos nem nas pontas, cortada no limite. */
export function cleanPhrase(text: string): string {
  return text.replace(/\s+/g, " ").trim().slice(0, PHRASE_MAX);
}

/*
 * A capa que a API mandou. Um código que o site não conhece (uma foto
 * retirada daqui, mas ainda no banco) ou uma enviada que não deu para ler
 * voltam para a automática, sem quebrar o painel.
 */
function toCover(image: ChosenImage | null, src: string | undefined): CoverChoice {
  if (image && "preset" in image && isCoverPhotoId(image.preset)) return { kind: "photo", id: image.preset };
  if (image && "uploadedAt" in image && src) return { kind: "upload", src };
  return { kind: "auto" };
}

/* A foto de perfil que a API mandou; o que não serve volta para as iniciais. */
function toAvatar(image: ChosenImage | null, src: string | undefined): AvatarChoice {
  if (image && "preset" in image && isProfileIconId(image.preset)) return { kind: "icon", id: image.preset };
  if (image && "uploadedAt" in image && src) return { kind: "upload", src };
  return { kind: "initials" };
}

/* A aparência da API, mais os endereços das fotos enviadas, vira o perfil da tela. */
export function toProfile(appearance: Appearance, uploads: UploadSources): GuestProfile {
  return {
    phrase: cleanPhrase(appearance.phrase),
    cover: toCover(appearance.cover, uploads.cover),
    avatar: toAvatar(appearance.avatar, uploads.avatar),
  };
}

/*
 * A parte da mudança que vai no PATCH: os padrões viram null, as escolhas do
 * Aegir viram o código e a frase vazia vira null (apaga). As fotos enviadas
 * ficam de fora: elas vão cada uma no seu PUT.
 */
export function toAppearanceChange(change: ProfileChange): AppearanceChange {
  const body: AppearanceChange = {};

  if (change.phrase !== undefined) body.phrase = cleanPhrase(change.phrase) || null;

  if (change.cover?.kind === "auto") body.cover = null;
  if (change.cover?.kind === "photo") body.cover = change.cover.id;

  if (change.avatar?.kind === "initials") body.avatar = null;
  if (change.avatar?.kind === "icon") body.avatar = change.avatar.id;

  return body;
}
