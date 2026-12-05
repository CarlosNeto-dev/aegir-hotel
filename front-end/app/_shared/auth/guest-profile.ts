import {
  isCoverPhotoId,
  isProfileIconId,
  type CoverPhotoId,
  type ProfileIconId,
} from "./profile-catalog";

/*
 * A capa e a foto de perfil têm três formas cada: a padrão, uma escolha da
 * lista do Aegir ou uma foto enviada pela pessoa (guardada como data URL,
 * já reduzida).
 */
export type CoverChoice =
  | { kind: "auto" }
  | { kind: "photo"; id: CoverPhotoId }
  | { kind: "upload"; src: string };

export type AvatarChoice =
  | { kind: "initials" }
  | { kind: "icon"; id: ProfileIconId }
  | { kind: "upload"; src: string };

export type GuestProfile = {
  phrase: string;
  cover: CoverChoice;
  avatar: AvatarChoice;
};

/* O limite da frase do perfil: cabe em duas linhas curtas, centralizadas. */
export const PHRASE_MAX = 80;

/* Quem nunca mexeu no perfil: sem frase, capa automática e as iniciais. */
export const DEFAULT_PROFILE: GuestProfile = {
  phrase: "",
  cover: { kind: "auto" },
  avatar: { kind: "initials" },
};

/*
 * Uma foto enviada só é aceita como imagem embutida (data:image/...) e com
 * tamanho de foto já reduzida. Um endereço qualquer vindo do armazenamento
 * nunca vira src: o localStorage pode ter sido editado à mão.
 */
const UPLOAD_PREFIX = /^data:image\/(png|jpeg|webp);base64,/;
const UPLOAD_MAX_CHARS = 1_500_000;

/* O aviso de que um perfil mudou, para o header e o painel lerem juntos. */
const PROFILE_EVENT = "aegir:profile";

/*
 * O perfil fica neste navegador até o back-end ter os campos (frase, capa e
 * foto). A chave leva um resumo do e-mail, e não o e-mail: assim cada conta
 * tem o seu perfil sem o endereço aparecer escrito no armazenamento.
 */
export function profileKey(email: string): string {
  const text = email.trim().toLowerCase();
  let hash = 0x811c9dc5;

  for (let index = 0; index < text.length; index += 1) {
    hash ^= text.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193);
  }

  return `profile:${(hash >>> 0).toString(36)}`;
}

/* A frase sem espaços repetidos nem nas pontas, cortada no limite. */
export function cleanPhrase(text: string): string {
  return text.replace(/\s+/g, " ").trim().slice(0, PHRASE_MAX);
}

/* Aceita a foto enviada só no formato que o site mesmo grava. */
export function isUploadSrc(value: unknown): value is string {
  return typeof value === "string" && value.length <= UPLOAD_MAX_CHARS && UPLOAD_PREFIX.test(value);
}

/* Lê uma escolha de capa salva; qualquer coisa estranha volta para a automática. */
function parseCover(value: unknown): CoverChoice {
  const choice = value as Partial<{ kind: string; id: unknown; src: unknown }> | null;
  if (choice?.kind === "photo" && isCoverPhotoId(choice.id)) return { kind: "photo", id: choice.id };
  if (choice?.kind === "upload" && isUploadSrc(choice.src)) return { kind: "upload", src: choice.src };
  return { kind: "auto" };
}

/* Lê uma escolha de foto salva; qualquer coisa estranha volta para as iniciais. */
function parseAvatar(value: unknown): AvatarChoice {
  const choice = value as Partial<{ kind: string; id: unknown; src: unknown }> | null;
  if (choice?.kind === "icon" && isProfileIconId(choice.id)) return { kind: "icon", id: choice.id };
  if (choice?.kind === "upload" && isUploadSrc(choice.src)) return { kind: "upload", src: choice.src };
  return { kind: "initials" };
}

/*
 * O texto salvo vira um perfil válido. Um JSON quebrado, um ícone que
 * deixou de existir ou uma frase grande demais nunca quebram o painel:
 * cada parte ruim volta para o padrão, e as boas ficam.
 */
export function parseProfile(raw: string | null): GuestProfile {
  if (!raw) return DEFAULT_PROFILE;

  let data: Partial<Record<keyof GuestProfile, unknown>>;
  try {
    data = JSON.parse(raw);
  } catch {
    return DEFAULT_PROFILE;
  }
  if (!data || typeof data !== "object") return DEFAULT_PROFILE;

  return {
    phrase: typeof data.phrase === "string" ? cleanPhrase(data.phrase) : "",
    cover: parseCover(data.cover),
    avatar: parseAvatar(data.avatar),
  };
}

/*
 * O useSyncExternalStore pede o mesmo objeto enquanto nada mudou: guardamos
 * o último texto lido de cada chave e o perfil que saiu dele.
 */
const cache = new Map<string, { raw: string | null; profile: GuestProfile }>();

/* O texto salvo, ou null quando o navegador não deixa ler o armazenamento. */
function storedText(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

/* O perfil de uma conta, sempre válido. Sem armazenamento, o padrão. */
export function readProfile(email: string): GuestProfile {
  const key = profileKey(email);
  const raw = storedText(key);
  const last = cache.get(key);
  if (last && last.raw === raw) return last.profile;

  const profile = parseProfile(raw);
  cache.set(key, { raw, profile });
  return profile;
}

/*
 * Grava o perfil e avisa quem está ouvindo. Devolve false quando o
 * navegador recusa (sem espaço, modo privado antigo), para a tela dizer
 * que a foto não foi guardada.
 */
export function writeProfile(email: string, profile: GuestProfile): boolean {
  const clean: GuestProfile = { ...profile, phrase: cleanPhrase(profile.phrase) };

  try {
    localStorage.setItem(profileKey(email), JSON.stringify(clean));
  } catch {
    return false;
  }

  window.dispatchEvent(new Event(PROFILE_EVENT));
  return true;
}

/*
 * Ouve as mudanças do perfil: as desta aba (o evento do site) e as de outra
 * aba aberta (o "storage" do navegador).
 */
export function subscribeProfile(listener: () => void): () => void {
  window.addEventListener(PROFILE_EVENT, listener);
  window.addEventListener("storage", listener);

  return () => {
    window.removeEventListener(PROFILE_EVENT, listener);
    window.removeEventListener("storage", listener);
  };
}
