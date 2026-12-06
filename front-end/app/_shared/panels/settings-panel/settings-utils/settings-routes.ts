import type { PointerKind } from "@/app/_shared/lib/device/pointer-kind";
import { PAGES } from "@/app/_shared/lib/pages";

export type SettingsSectionId =
  | "presets"
  | "pointer"
  | "letters"
  | "graphics"
  | "speed"
  | "accessibility"
  | "screen";

type SectionText = { label: string; summary: string };

const SECTIONS: Record<Exclude<SettingsSectionId, "pointer">, SectionText> = {
  presets: {
    label: "Predefinições",
    summary: "Leve, Médio ou Pesado: uma escolha ajusta tudo de uma vez.",
  },
  letters: {
    label: "Letras",
    summary: "A fonte do site e o efeito das letras que entram e somem na rolagem.",
  },
  graphics: {
    label: "Gráficos",
    summary: "O que aparece desenhado na página.",
  },
  speed: {
    label: "Velocidade",
    summary: "O tempo das animações e o quanto você rola em cada parte.",
  },
  accessibility: {
    label: "Acessibilidade",
    summary: "Tamanho do texto, contraste, movimento e foco.",
  },
  screen: {
    label: "Tela",
    summary: "Como a página aparece nesta tela.",
  },
};

const POINTER_SECTION: Record<PointerKind, SectionText> = {
  mouse: {
    label: "Cursor",
    summary: "O formato e a cor do ponteiro do mouse.",
  },
  touch: {
    label: "Toque",
    summary: "O efeito que aparece onde o dedo toca a tela.",
  },
  remote: {
    label: "Destaque",
    summary: "A moldura que anda entre os botões com as setas do controle.",
  },
};

// Na TV, só o que muda alguma coisa na landing da TV. A "Tela" fica nas
// duas landings: a chave "Modo TV" dela é o único jeito de sair da TV.
const TV_SECTIONS: Partial<Record<SettingsSectionId, SectionText>> = {
  letters: { label: "Fonte", summary: "A fonte dos títulos e dos textos." },
  graphics: { label: "Fotos", summary: "O formato das fotos e dos cartões." },
  accessibility: { label: "Acessibilidade", summary: "Tamanho do texto, contraste e movimento." },
};

/*
 * As partes da seção Gráficos. Cada página mostra só as que mudam algo nela:
 * a rolagem suave só serve onde se rola, e o rodapé só existe na landing.
 */
export type GraphicsPart = "smoothScroll" | "photoShape" | "footer";

type RouteSettings = {
  label: string;
  sections: readonly SettingsSectionId[];
  graphics: readonly GraphicsPart[];
};

const TV_ROUTE = {
  label: "Página inicial · TV",
  sections: ["letters", "graphics", "accessibility", "screen"],
  graphics: ["photoShape"],
} as const satisfies RouteSettings;

const ROUTES = [
  {
    match: (pathname: string) => pathname === "/",
    label: "Página inicial",
    sections: ["presets", "pointer", "letters", "graphics", "speed", "accessibility", "screen"],
    graphics: ["smoothScroll", "photoShape", "footer"],
  },
  {
    match: (pathname: string) => pathname.startsWith(PAGES.payments),
    label: "Pagamento",
    sections: ["pointer"],
    graphics: [],
  },
  {
    match: (pathname: string) => pathname.startsWith(PAGES.resetPassword),
    label: "Redefinir senha",
    sections: ["pointer"],
    graphics: [],
  },
  {
    // A página de cada suíte: fotos grandes, títulos e trocas animadas, então
    // a fonte, o formato das fotos e o tempo mudam algo aqui. Ela rola (a
    // rolagem suave serve), mas não tem rodapé.
    match: (pathname: string) => pathname.startsWith(`${PAGES.accommodations}/`),
    label: "Acomodações",
    sections: ["pointer", "letters", "graphics", "speed", "accessibility"],
    graphics: ["smoothScroll", "photoShape"],
  },
  {
    // A lista: o mesmo, mas é uma tela só. Sem rolagem e sem rodapé, dos
    // Gráficos sobra o formato das fotos.
    match: (pathname: string) => pathname.startsWith(PAGES.accommodations),
    label: "Acomodações",
    sections: ["pointer", "letters", "graphics", "speed", "accessibility"],
    graphics: ["photoShape"],
  },
  {
    match: (pathname: string) => pathname.startsWith(PAGES.myBookings),
    label: "Minhas reservas",
    sections: ["pointer", "accessibility"],
    graphics: [],
  },
] as const satisfies readonly (RouteSettings & { match: (pathname: string) => boolean })[];

export function getRouteSettings(pathname: string, tv = false): RouteSettings {
  const route = ROUTES.find((item) => item.match(pathname)) ?? ROUTES[0];
  return tv && route === ROUTES[0] ? TV_ROUTE : route;
}
export function getSectionText(
  id: SettingsSectionId,
  pointer: PointerKind,
  tv = false,
): SectionText {
  if (tv && TV_SECTIONS[id]) return TV_SECTIONS[id];
  return id === "pointer" ? POINTER_SECTION[pointer] : SECTIONS[id];
}
