import {
  changeAppearance,
  fetchAppearance,
  fetchImage,
  sendImage,
  type Appearance,
  type ImageFailure,
  type ImageKind,
} from "@/app/_shared/lib/api/endpoints/appearance";
import {
  cleanPhrase,
  DEFAULT_PROFILE,
  toAppearanceChange,
  toProfile,
  type AvatarChoice,
  type CoverChoice,
  type GuestProfile,
  type ImageUpload,
  type ProfileChange,
  type UploadSources,
} from "./guest-profile";

/* Por que uma mudança não foi salva. É o mesmo motivo do envio de foto. */
export type SaveFailure = ImageFailure;

/*
 * O perfil de uma conta só (a que entrou). version sobe a cada mudança
 * local, para uma leitura da API que chegue atrasada não apagar o que a
 * pessoa acabou de escolher.
 */
type State = {
  email: string;
  profile: GuestProfile;
  loaded: boolean;
  version: number;
};

const IMAGE_KINDS: readonly ImageKind[] = ["avatar", "cover"];

/* As chaves do perfil antigo, de quando ele morava no localStorage (#160). */
const LOCAL_PREFIX = "profile:";

/*
 * Quanto esperar para soltar o endereço de uma foto que saiu: a troca suave
 * ainda mostra uma cópia parada dela por um instante.
 */
const RELEASE_DELAY = 2000;

let state: State = { email: "", profile: DEFAULT_PROFILE, loaded: false, version: 0 };
let loading: Promise<void> | null = null;
let forgotLocal = false;
const listeners = new Set<() => void>();

/* Avisa cada assinante (o useSyncExternalStore do header e do painel). */
function emit(): void {
  listeners.forEach((listener) => listener());
}

/* Solta o endereço blob: de uma foto enviada que saiu da tela. */
function releaseLater(choice: CoverChoice | AvatarChoice): void {
  if (choice.kind !== "upload") return;
  const { src } = choice;
  setTimeout(() => URL.revokeObjectURL(src), RELEASE_DELAY);
}

/* Outra conta entrou: o perfil da anterior some da memória. */
function reset(email: string): void {
  releaseLater(state.profile.cover);
  releaseLater(state.profile.avatar);
  state = { email, profile: DEFAULT_PROFILE, loaded: false, version: state.version + 1 };
  loading = null;
  emit();
}

/*
 * O perfil antigo ficava no localStorage até a API ter os campos. Agora ele
 * vive na conta; as cópias velhas (fotos inteiras em texto) só ocupariam
 * espaço, então saem uma vez por visita. Sem acesso ao armazenamento não há
 * o que limpar.
 */
function forgetLocalProfiles(): void {
  if (forgotLocal) return;
  forgotLocal = true;

  try {
    const keys = Object.keys(localStorage).filter((key) => key.startsWith(LOCAL_PREFIX));
    keys.forEach((key) => localStorage.removeItem(key));
  } catch {}
}

/* Lê os bytes de cada foto enviada e cria o endereço que o <img> usa. */
async function readUploads(appearance: Appearance): Promise<UploadSources> {
  const uploads: UploadSources = {};
  const kinds = IMAGE_KINDS.filter((kind) => {
    const image = appearance[kind];
    return image !== null && "uploadedAt" in image;
  });

  const images = await Promise.all(kinds.map((kind) => fetchImage(kind)));
  kinds.forEach((kind, index) => {
    const image = images[index];
    if (image) uploads[kind] = URL.createObjectURL(image);
  });

  return uploads;
}

/*
 * Lê o perfil da conta na API. Se outra conta entrou, ou a pessoa mudou algo
 * enquanto esperava (version), a leitura é descartada e os endereços das
 * fotos criados para ela são soltos.
 */
async function fetchProfile(email: string): Promise<void> {
  forgetLocalProfiles();
  const version = state.version;
  const result = await fetchAppearance();
  if (!result.ok) return;

  const uploads = await readUploads(result.appearance);
  if (state.email !== email || state.version !== version) {
    Object.values(uploads).forEach((src) => URL.revokeObjectURL(src));
    return;
  }

  state = { ...state, profile: toProfile(result.appearance, uploads), loaded: true };
  emit();
}

/* A foto nova aparece na hora, de um endereço criado aqui com os próprios bytes. */
function shown(upload: ImageUpload): { kind: "upload"; src: string } {
  return { kind: "upload", src: URL.createObjectURL(upload.image) };
}

/* O perfil como fica com a mudança, antes de a API responder. */
function applyChange(profile: GuestProfile, change: ProfileChange): GuestProfile {
  const { cover, avatar } = change;

  return {
    phrase: change.phrase === undefined ? profile.phrase : cleanPhrase(change.phrase),
    cover: cover ? (cover.kind === "upload" ? shown(cover) : cover) : profile.cover,
    avatar: avatar ? (avatar.kind === "upload" ? shown(avatar) : avatar) : profile.avatar,
  };
}

/*
 * Manda a mudança: um PATCH para a frase e as escolhas do Aegir, um PUT
 * para cada foto enviada. Para no primeiro erro.
 */
async function send(change: ProfileChange): Promise<SaveFailure | null> {
  const body = toAppearanceChange(change);
  if (Object.keys(body).length > 0) {
    const result = await changeAppearance(body);
    if (!result.ok) return "failed";
  }

  for (const kind of IMAGE_KINDS) {
    const choice = change[kind];
    if (choice?.kind !== "upload") continue;
    const result = await sendImage(kind, choice.image);
    if (!result.ok) return result.failure;
  }

  return null;
}

/*
 * A API recusou: cada parte volta ao que era, mas só se a pessoa não mudou
 * aquela parte de novo enquanto esperava (a escolha mais nova vale).
 */
function revert(previous: GuestProfile, optimistic: GuestProfile, beforeRevert?: () => void): void {
  const current = state.profile;
  const next = {
    phrase: current.phrase === optimistic.phrase ? previous.phrase : current.phrase,
    cover: current.cover === optimistic.cover ? previous.cover : current.cover,
    avatar: current.avatar === optimistic.avatar ? previous.avatar : current.avatar,
  };

  if (optimistic.cover !== previous.cover) releaseLater(optimistic.cover);
  if (optimistic.avatar !== previous.avatar) releaseLater(optimistic.avatar);

  const changed = next.phrase !== current.phrase || next.cover !== current.cover || next.avatar !== current.avatar;
  if (!changed) return;

  beforeRevert?.();
  state = { ...state, profile: next };
  emit();
}

/* O perfil de uma conta. Antes de a API responder (e no servidor), o padrão. */
export function readProfile(email: string): GuestProfile {
  return email && state.email === email ? state.profile : DEFAULT_PROFILE;
}

/* Avisa o header e o painel quando o perfil muda. */
export function subscribeProfile(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/*
 * Busca o perfil na API uma vez por conta. O header e o painel chamam
 * juntos, e os dois esperam a mesma leitura. Uma leitura que falhou tenta
 * de novo na próxima vez que alguém pedir.
 */
export function loadProfile(email: string): Promise<void> {
  if (!email) return Promise.resolve();
  if (state.email !== email) reset(email);
  if (state.loaded) return Promise.resolve();
  if (loading) return loading;

  const run = fetchProfile(email).finally(() => {
    if (loading === run) loading = null;
  });
  loading = run;
  return run;
}

/*
 * Salva uma mudança. Ela aparece na hora (a pessoa não espera a rede) e
 * volta atrás se a API recusar; beforeRevert roda logo antes da volta, para
 * a tela preparar a troca suave também nela. Devolve null quando deu certo.
 */
export async function saveProfile(
  email: string,
  change: ProfileChange,
  beforeRevert?: () => void,
): Promise<SaveFailure | null> {
  if (!email || state.email !== email) return "failed";

  const previous = state.profile;
  const optimistic = applyChange(previous, change);
  state = { ...state, profile: optimistic, version: state.version + 1 };
  emit();

  const failure = await send(change);
  if (state.email !== email) return failure;

  if (failure) {
    revert(previous, optimistic, beforeRevert);
    return failure;
  }

  if (optimistic.cover !== previous.cover) releaseLater(previous.cover);
  if (optimistic.avatar !== previous.avatar) releaseLater(previous.avatar);
  return null;
}
