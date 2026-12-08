import type { PointerKind } from "@/app/_shared/lib/device/pointer-kind";
import { PAGES } from "@/app/_shared/lib/pages";

/* As seções do painel de Ajustes, na ordem em que a landing mostra todas. */
export type SettingsSectionId =
  | "presets"
  | "pointer"
  | "letters"
  | "graphics"
  | "speed"
  | "accessibility"
  | "screen";

/* O título e o resumo que abrem cada seção do painel. */
type SectionText = { label: string; summary: string };

/*
 * As partes da seção Gráficos. Cada página mostra só as que mudam algo nela:
 * a rolagem suave só serve onde se rola, e o rodapé só existe na landing.
 */
export type GraphicsPart = "smoothScroll" | "photoShape" | "footer";

/* O que o painel mostra numa página: o nome dela, as seções e as partes dos Gráficos. */
type RouteSettings = {
  label: string;
  sections: readonly SettingsSectionId[];
  graphics: readonly GraphicsPart[];
};

/* O Ponteiro fica de fora: o texto dele muda com o aparelho (POINTER_SECTION). */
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

/*
 * Na TV, só o que muda alguma coisa na landing da TV. A "Tela" fica em toda
 * página com versão de TV (as duas landings, a lista, a suíte e Dados da
 * conta), mas só fora da produção (TV_SWITCH_SHOWN).
 */
const TV_SECTIONS: Partial<Record<SettingsSectionId, SectionText>> = {
  letters: { label: "Fonte", summary: "A fonte dos títulos e dos textos." },
  graphics: { label: "Fotos", summary: "O formato das fotos e dos cartões." },
  accessibility: { label: "Acessibilidade", summary: "Tamanho do texto, contraste e movimento." },
};

/* A landing da TV, no lugar da landing comum quando a tela é uma TV. */
const TV_ROUTE = {
  label: "Página inicial · TV",
  sections: ["letters", "graphics", "accessibility", "screen"],
  graphics: ["photoShape"],
} as const satisfies RouteSettings;

/*
 * Vale a primeira rota que casa com o caminho, então a ordem importa: a
 * suíte (/acomodacoes/...) vem antes da lista (/acomodacoes). A primeira, a
 * landing, também serve para qualquer caminho que não case com nenhuma.
 */
const ROUTES = [
  {
    match: (pathname: string) => pathname === "/",
    label: "Página inicial",
    sections: ["presets", "pointer", "letters", "graphics", "speed", "accessibility", "screen"],
    graphics: ["smoothScroll", "photoShape", "footer"],
  },
  {
    // Um formulário só, sem rolagem e sem animação: como em Minhas reservas,
    // ficam o ponteiro e a acessibilidade (texto, contraste, foco servem aqui).
    match: (pathname: string) => pathname.startsWith(PAGES.resetPassword),
    label: "Redefinir senha",
    sections: ["pointer", "accessibility"],
    graphics: [],
  },
  {
    // O link do PIX: o mesmo cartão curto de redefinir a senha.
    match: (pathname: string) => pathname.startsWith(PAGES.pix),
    label: "Pagamento PIX",
    sections: ["pointer", "accessibility"],
    graphics: [],
  },
  {
    // O link da troca de e-mail: o mesmo cartão curto.
    match: (pathname: string) => pathname.startsWith(PAGES.confirmEmail),
    label: "Confirmar e-mail",
    sections: ["pointer", "accessibility"],
    graphics: [],
  },
  {
    // A página de cada suíte: uma tela só, sem rolagem e sem letras que
    // entram e somem. Letras, Velocidade e Gráficos não mudam nada aqui;
    // ficam o cursor, a acessibilidade e a Tela (ela tem versão de TV).
    match: (pathname: string) => pathname.startsWith(`${PAGES.accommodations}/`),
    label: "Acomodações",
    sections: ["pointer", "accessibility", "screen"],
    graphics: [],
  },
  {
    // A lista: o mesmo, mas é uma tela só. Sem rolagem e sem rodapé, dos
    // Gráficos sobra o formato das fotos.
    match: (pathname: string) => pathname.startsWith(PAGES.accommodations),
    label: "Acomodações",
    sections: ["pointer", "letters", "graphics", "speed", "accessibility", "screen"],
    graphics: ["photoShape"],
  },
  {
    match: (pathname: string) => pathname.startsWith(PAGES.myBookings),
    label: "Minhas reservas",
    sections: ["pointer", "accessibility"],
    graphics: [],
  },
  {
    // Cartões que abrem no lugar, sem cena: ficam o ponteiro e a
    // acessibilidade, como em Minhas reservas, e a Tela, porque a página
    // tem versão de TV (o controle remoto anda entre os cartões).
    match: (pathname: string) => pathname.startsWith(PAGES.accountData),
    label: "Dados da conta",
    sections: ["pointer", "accessibility", "screen"],
    graphics: [],
  },
] as const satisfies readonly (RouteSettings & { match: (pathname: string) => boolean })[];

/*
 * A chave "Modo TV" é só para testar (decisão do Neto, 2026-12-06): no
 * build de produção a seção "Tela" some, e uma TV de verdade fica sempre
 * em TV. No next dev e nos testes ela aparece; o #tv funciona sempre.
 */
const TV_SWITCH_SHOWN = process.env.NODE_ENV !== "production";

/*
 * O que o painel mostra na página do caminho. Na TV, a landing vira a da TV.
 * Sem a chave "Modo TV" (tvSwitch), a seção "Tela" sai. A chave chega como
 * argumento, e os testes a desligam por ele.
 */
export function getRouteSettings(
  pathname: string,
  tv = false,
  tvSwitch = TV_SWITCH_SHOWN,
): RouteSettings {
  const found = ROUTES.find((item) => item.match(pathname)) ?? ROUTES[0];
  const route = tv && found === ROUTES[0] ? TV_ROUTE : found;
  if (tvSwitch) return route;
  return { ...route, sections: route.sections.filter((id) => id !== "screen") };
}

/*
 * O título e o resumo de uma seção. Na TV vale o texto próprio dela, quando
 * existe. O Ponteiro muda de nome com o aparelho: Cursor, Toque ou Destaque.
 */
export function getSectionText(
  id: SettingsSectionId,
  pointer: PointerKind,
  tv = false,
): SectionText {
  if (tv && TV_SECTIONS[id]) return TV_SECTIONS[id];
  return id === "pointer" ? POINTER_SECTION[pointer] : SECTIONS[id];
}
