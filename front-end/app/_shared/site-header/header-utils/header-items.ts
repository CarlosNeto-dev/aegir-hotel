import { PAGES } from "@/app/_shared/lib/pages";
import { DAY_END, DAY_START, formatHour } from "@/app/_shared/lib/data/day-moments";
import { capitalize, numberWords } from "@/app/_shared/lib/data/number-words";
import { PHOTOS } from "@/app/_shared/lib/data/photos";
import { SPOTS } from "@/app/_shared/lib/data/island";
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
    id: "ilha",
    label: "A ilha",
    summary: `Milos em ${numberWords(SPOTS.length)} lugares`,
    // Uma foto de verdade da ilha (Kleftiko), no tom das outras: o mapa em
    // miniatura destoava dos cartões ao lado.
    photo: thumbSrc("spot-kleftiko"),
    href: "#ilha",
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

export const ACTIONS = {
  account: { label: "Entrar", controls: "painel-conta" },
  accountData: { label: "Dados da conta", controls: "painel-conta" },
  settings: { label: "Ajustes", controls: "painel-ajustes" },
} as const;

/*
 * As abas do header nas páginas da conta. São páginas (Link do Next); os
 * "Dados da conta" ficam fora daqui porque abrem o painel, não uma página.
 */
export const ACCOUNT_TABS = [
  { id: "bookings", label: "Minhas reservas", href: PAGES.myBookings },
  { id: "payments", label: "Pagamentos", href: PAGES.payments },
] as const;

/* O header da TV divide o menu em dois lados da marca; com número ímpar, a esquerda leva um a mais. */
const TV_SPLIT = Math.ceil(NAV_ITEMS.length / 2);

export const NAV_LEFT = NAV_ITEMS.slice(0, TV_SPLIT);

export const NAV_RIGHT = NAV_ITEMS.slice(TV_SPLIT);
