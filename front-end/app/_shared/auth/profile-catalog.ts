/*
 * O que a pessoa pode escolher para o perfil: os ícones da foto de perfil e
 * as fotos da capa. Os ícones são desenhos do próprio Aegir (o desenho de
 * cada um fica em ProfileIcon), em duas famílias: "Traço único" (as coisas
 * de Milos) e "Céu de Milos" (o céu de lá).
 */

export const LINE_ICONS = [
  { id: "serpent", label: "Jörmungandr" },
  { id: "wave", label: "Onda" },
  { id: "sunset", label: "Pôr do sol" },
  { id: "moon", label: "Lua" },
  { id: "octopus", label: "Polvo" },
  { id: "amphora", label: "Ânfora" },
  { id: "olive", label: "Oliveira" },
  { id: "sailboat", label: "Veleiro" },
  { id: "shell", label: "Concha" },
  { id: "compass", label: "Rosa dos ventos" },
  { id: "gulls", label: "Gaivotas" },
  { id: "anchor", label: "Âncora" },
] as const;

export const SKY_ICONS = [
  { id: "pleiades", label: "Plêiades" },
  { id: "north-star", label: "Estrela do Norte" },
  { id: "great-bear", label: "Ursa Maior" },
  { id: "orion", label: "Órion" },
  { id: "serpens", label: "Serpente" },
  { id: "lighthouse", label: "Farol" },
  { id: "moon-phases", label: "Fases da lua" },
  { id: "sky-compass", label: "Rosa celeste" },
] as const;

export type ProfileIconId =
  | (typeof LINE_ICONS)[number]["id"]
  | (typeof SKY_ICONS)[number]["id"];

export type IconFamily = "line" | "sky";

const ICON_LABELS = new Map<string, string>(
  [...LINE_ICONS, ...SKY_ICONS].map((icon) => [icon.id, icon.label]),
);

const SKY_IDS = new Set<string>(SKY_ICONS.map((icon) => icon.id));

export function isProfileIconId(value: unknown): value is ProfileIconId {
  return typeof value === "string" && ICON_LABELS.has(value);
}

export function iconLabel(id: ProfileIconId): string {
  return ICON_LABELS.get(id) ?? id;
}

export function iconFamily(id: ProfileIconId): IconFamily {
  return SKY_IDS.has(id) ? "sky" : "line";
}

/*
 * A capa "Automática" troca de foto com o tema: a vista aérea de dia, a
 * falésia acesa à noite. As outras são fotos fixas de public/photos.
 */
export const AUTO_COVER = { light: "aerial-view", dark: "night-cliff" } as const;

export const COVER_PHOTOS = [
  { id: "aerial-sunset", label: "A baía ao pôr do sol" },
  { id: "main-pool", label: "A piscina principal" },
  { id: "suite-cliff-pool", label: "A piscina da Suíte Falésia" },
  { id: "cliff-terraces", label: "Os terraços na falésia" },
  { id: "spot-sarakiniko", label: "Sarakiniko" },
  { id: "spot-kleftiko", label: "Kleftiko" },
  { id: "electric-boat-kleftiko", label: "O barco para Kleftiko" },
] as const;

export type CoverPhotoId = (typeof COVER_PHOTOS)[number]["id"];

const COVER_IDS = new Set<string>(COVER_PHOTOS.map((photo) => photo.id));

export function isCoverPhotoId(value: unknown): value is CoverPhotoId {
  return typeof value === "string" && COVER_IDS.has(value);
}
