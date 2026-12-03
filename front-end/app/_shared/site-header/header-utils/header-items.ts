import { DAY_END, DAY_START, formatHour } from "@/app/_shared/lib/data/day-moments";
import { capitalize, numberWords } from "@/app/_shared/lib/data/number-words";
import { PHOTOS } from "@/app/_shared/lib/data/photos";
import { JOURNEY_PLACES, thumbSrc } from "@/app/_shared/lib/data/places";

export type NavItem = {
  id: string;
  label: string;
  summary: string;
  photo: string;
  href: `#${string}`;
};

export const NAV_ITEMS = [
  {
    id: "abertura",
    label: "Abertura",
    summary: "O hotel inteiro, de cima",
    photo: thumbSrc("aerial-sunset"),
    href: "#abertura",
  },
  {
    id: "percurso",
    label: "Percurso",
    summary: `${capitalize(numberWords(JOURNEY_PLACES.length))} lugares, um de cada vez`,
    photo: thumbSrc("arrival-pavilion"),
    href: "#percurso",
  },
  {
    id: "suites",
    label: "Onde dormir",
    summary: "Suítes e vilas de frente para o mar",
    photo: thumbSrc("suite-cliff"),
    href: "#suites",
  },
  {
    id: "dia",
    label: "Sol a sol",
    summary: `Um dia no hotel, das ${formatHour(DAY_START)} às ${formatHour(DAY_END)}`,
    photo: thumbSrc("all-day-terrace"),
    href: "#dia",
  },
  {
    id: "galeria",
    label: "Galeria",
    summary: `O hotel em ${numberWords(PHOTOS.length, true)} fotos`,
    photo: thumbSrc("main-pool"),
    href: "#galeria",
  },
] as const satisfies readonly NavItem[];

export type SectionId = (typeof NAV_ITEMS)[number]["id"];

export const BRAND = { label: "Aegir", href: "#abertura" } as const;

/*
 * Todo "Reservar" do site leva à página das acomodações, que lista os tipos
 * da API. É uma página, não uma seção: use com o Link do Next, nunca com o
 * SectionLink.
 */
export const CTA = { label: "Reservar", href: "/acomodacoes" } as const;

export const ACTIONS = {
  account: { label: "Entrar", controls: "painel-conta" },
  settings: { label: "Ajustes", controls: "painel-ajustes" },
} as const;

/* O header da TV divide o menu em dois lados da marca; com número ímpar, a esquerda leva um a mais. */
const TV_SPLIT = Math.ceil(NAV_ITEMS.length / 2);

export const NAV_LEFT = NAV_ITEMS.slice(0, TV_SPLIT);

export const NAV_RIGHT = NAV_ITEMS.slice(TV_SPLIT);
