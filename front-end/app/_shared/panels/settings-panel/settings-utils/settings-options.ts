import type { PhotoQualityId } from "@/app/_shared/lib/photo-quality";

/*
 * As opções de cada ajuste, na ordem em que o painel as mostra. Os tipos dos
 * ids saem das próprias listas, mais abaixo.
 */

/*
 * As cores do cursor, do toque e da moldura de foco. Cada id aponta para uma
 * variável do CSS, --color-<id> (applySettings).
 */
export const COLOR_OPTIONS = [
  { id: "ink", label: "Tinta" },
  { id: "moss", label: "Musgo" },
  { id: "sea", label: "Mar" },
] as const;

export const CURSOR_OPTIONS = [
  { id: "system", label: "Sistema" },
  { id: "circle", label: "Círculo" },
  { id: "ring", label: "Anel" },
  { id: "dot", label: "Ponto" },
  { id: "ring-dot", label: "Anel com ponto" },
  { id: "crosshair", label: "Mira" },
  { id: "diamond", label: "Diamante" },
  { id: "trail", label: "Rastro" },
] as const;

export const TOUCH_OPTIONS = [
  { id: "none", label: "Nenhum" },
  { id: "wave", label: "Onda" },
  { id: "ring", label: "Anel" },
  { id: "dot", label: "Ponto" },
  { id: "spark", label: "Brilho" },
] as const;

/* A moldura que anda entre os botões com as setas do controle remoto. */
export const FOCUS_OPTIONS = [
  { id: "frame", label: "Moldura" },
  { id: "thick", label: "Moldura grossa" },
  { id: "glow", label: "Brilho" },
  { id: "fill", label: "Preenchido" },
] as const;

export const TEXT_SIZE_OPTIONS = [
  { id: "normal", label: "Normal" },
  { id: "large", label: "Grande" },
  { id: "larger", label: "Maior" },
] as const;

export const ACCESSIBILITY_SWITCHES = [
  {
    id: "highContrast",
    label: "Alto contraste",
    summary: "Textos secundários e bordas mais fortes.",
  },
  {
    id: "strongFocus",
    label: "Foco reforçado",
    summary: "A moldura de quem navega pelo teclado fica mais grossa.",
  },
] as const;

export const PRESET_OPTIONS = [
  {
    id: "light",
    label: "Leve",
    summary: "Para aparelhos mais simples: sem efeitos, fotos mais leves e a página mais rápida.",
  },
  {
    id: "medium",
    label: "Médio",
    summary: "Rolagem suave, sem o efeito das letras.",
  },
  {
    id: "heavy",
    label: "Pesado",
    summary: "Rolagem suave, o efeito das letras e as fotos na qualidade máxima.",
  },
] as const;

export const SPEED_OPTIONS = [
  { id: "slow", label: "Calma" },
  { id: "normal", label: "Normal" },
  { id: "fast", label: "Rápida" },
] as const;

/* As fontes extras só são baixadas quando escolhidas (veja layout.tsx e _settings.scss). */
export const FONT_OPTIONS = [
  {
    id: "classic",
    label: "Clássica",
    hint: "Serifa de revista com texto limpo",
    title: "var(--font-title-web), Georgia, serif",
    body: "var(--font-body-web), system-ui, sans-serif",
  },
  {
    id: "elegant",
    label: "Elegante",
    hint: "Serifa fina e delicada",
    title: "var(--font-elegant-title), Georgia, serif",
    body: "var(--font-elegant-body), system-ui, sans-serif",
  },
  {
    id: "modern",
    label: "Moderna",
    hint: "Serifa forte e texto redondo",
    title: "var(--font-modern-title), Georgia, serif",
    body: "var(--font-modern-body), system-ui, sans-serif",
  },
  {
    id: "easy",
    label: "Leitura fácil",
    hint: "Letras bem diferentes entre si",
    title: "var(--font-easy), system-ui, sans-serif",
    body: "var(--font-easy), system-ui, sans-serif",
  },
] as const;

/* "fragments" é a hélice (DNA): o id antigo fica, para quem já tinha escolhido. */
export const FOOTER_OPTIONS = [
  { id: "simple", label: "Simples" },
  { id: "fragments", label: "Hélice" },
  { id: "shell", label: "Concha" },
] as const;

/* O formato das fotos do site inteiro (PhotoFragment), escolhido nos Ajustes. */
export const PHOTO_SHAPE_OPTIONS = [
  { id: "rounded", label: "Cantos redondos" },
  { id: "square", label: "Retas" },
  { id: "arch", label: "Arco" },
  { id: "fragment", label: "Fragmentos" },
] as const;

export const GRAPHICS_SWITCHES = [
  {
    id: "smoothScroll",
    label: "Rolagem suave",
    summary: "A roda do mouse desliza e para devagar, em vez de pular.",
  },
] as const;

/* Os ids de cada lista: uma opção nova numa lista já vale no tipo dela. */
export type ColorId = (typeof COLOR_OPTIONS)[number]["id"];
export type CursorId = (typeof CURSOR_OPTIONS)[number]["id"];
export type TouchId = (typeof TOUCH_OPTIONS)[number]["id"];
export type FocusId = (typeof FOCUS_OPTIONS)[number]["id"];
export type TextSizeId = (typeof TEXT_SIZE_OPTIONS)[number]["id"];
export type SwitchId = (typeof ACCESSIBILITY_SWITCHES)[number]["id"];
export type GraphicsId = (typeof GRAPHICS_SWITCHES)[number]["id"];
export type FontId = (typeof FONT_OPTIONS)[number]["id"];
export type FooterId = (typeof FOOTER_OPTIONS)[number]["id"];
export type PhotoShapeId = (typeof PHOTO_SHAPE_OPTIONS)[number]["id"];
export type SpeedId = (typeof SPEED_OPTIONS)[number]["id"];
export type PresetId = (typeof PRESET_OPTIONS)[number]["id"];

/*
 * Todos os Ajustes. Cada chave de GRAPHICS_SWITCHES e de
 * ACCESSIBILITY_SWITCHES entra como um liga/desliga.
 */
export type Settings = {
  cursor: CursorId;
  cursorColor: ColorId;
  touch: TouchId;
  touchColor: ColorId;
  focus: FocusId;
  focusColor: ColorId;
  letters: boolean;
  speed: SpeedId;
  textSize: TextSizeId;
  footer: FooterId;
  font: FontId;
  photoShape: PhotoShapeId;
  /* O peso dos arquivos das fotos (lib/photo-quality.ts). Só a predefinição muda; fica no aparelho. */
  photoQuality: PhotoQualityId;
} & Record<GraphicsId, boolean> &
  Record<SwitchId, boolean>;

/* O que uma predefinição decide. O resto fica como a pessoa deixou (applyPreset). */
export type PresetValues = Pick<
  Settings,
  "cursor" | "letters" | "photoShape" | "smoothScroll" | "speed" | "photoQuality"
>;

export const PRESETS: Record<PresetId, PresetValues> = {
  light: {
    cursor: "system",
    letters: false,
    photoShape: "rounded",
    smoothScroll: false,
    speed: "fast",
    photoQuality: "light",
  },
  medium: {
    cursor: "system",
    letters: false,
    photoShape: "rounded",
    smoothScroll: true,
    speed: "normal",
    photoQuality: "medium",
  },
  heavy: {
    cursor: "system",
    letters: true,
    photoShape: "rounded",
    smoothScroll: true,
    speed: "normal",
    photoQuality: "heavy",
  },
};

/*
 * Os Ajustes de quem nunca escolheu nada: o Médio e os padrões do resto. Na
 * primeira visita, o settings-script troca o Médio pela predefinição que o
 * aparelho aguenta.
 */
export const DEFAULT_SETTINGS: Settings = {
  ...PRESETS.medium,
  cursorColor: "ink",
  touch: "none",
  touchColor: "ink",
  focus: "frame",
  focusColor: "ink",
  textSize: "normal",
  footer: "simple",
  font: "classic",
  highContrast: false,
  strongFocus: false,
};

/* A chave dos Ajustes no localStorage. */
export const SETTINGS_KEY = "settings";

/*
 * A predefinição que os Ajustes repetem, para o cartão dela aparecer marcado.
 * null quando nenhuma bate: algo foi mudado à mão ("Personalizado").
 */
export function matchPreset(settings: Settings): PresetId | null {
  const match = PRESET_OPTIONS.find(({ id }) =>
    Object.entries(PRESETS[id]).every(
      ([key, value]) => settings[key as keyof PresetValues] === value,
    ),
  );

  return match?.id ?? null;
}

/*
 * O caminho do vídeo de demonstração de uma opção, sem a extensão: o
 * DemoVideo oferece o .webm e o .mp4.
 */
export function demoVideo(
  group: "cursor" | "touch" | "focus" | "letters" | "footer",
  id: string,
): string {
  return `/videos/settings/${group}-${id}`;
}
