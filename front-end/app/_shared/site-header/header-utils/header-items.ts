import { PAGES } from "@/app/_shared/lib/pages";
import { DAY_END, DAY_START, formatHour } from "@/app/_shared/lib/data/day-moments";
import { capitalize, numberWords } from "@/app/_shared/lib/data/number-words";
import { PHOTOS } from "@/app/_shared/lib/data/photos";
import { SPOTS } from "@/app/_shared/lib/data/island";
import { JOURNEY_PLACES, thumbSrc } from "@/app/_shared/lib/data/places";

/*
 * Uma seção da landing nos menus: o id é o da âncora na página; summary e
 * photo aparecem no cartão do leque do celular.
 */
export type NavItem = {
  id: string;
  label: string;
  summary: string;
  photo: string;
  href: `#${string}`;
};

/*
 * As seções da landing, na ordem da página. Uma lista só para o header, o
 * leque do celular, o aside e o rodapé.
 */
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
    /*
     * Uma foto de verdade da ilha (Kleftiko), no tom das outras: o mapa em
     * miniatura destoava dos cartões ao lado.
     */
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

/* A marca é um link para a Abertura, o topo da landing. */
export const BRAND = { label: "Aegir", href: "#abertura" } as const;

/*
 * Os botões que abrem painéis. `controls` é o id do painel: o botão o lê para
 * o aria-controls e o painel, para o próprio id, então os dois não divergem.
 */
export const ACTIONS = {
  account: { label: "Entrar", controls: "painel-conta" },
  settings: { label: "Ajustes", controls: "painel-ajustes" },
} as const;

/*
 * As abas do header nas páginas da conta. As duas são páginas (Link do
 * Next): "Dados da conta" deixou de abrir o painel quando ganhou a página
 * dela (#214). Não há aba de Pagamentos: o PIX mora em cada reserva
 * pendente de Minhas reservas (#170).
 */
export const ACCOUNT_TABS = [
  { id: "bookings", label: "Minhas reservas", href: PAGES.myBookings },
  { id: "accountData", label: "Dados da conta", href: PAGES.accountData },
] as const;

/*
 * O header da TV divide o menu em dois lados da marca; com número ímpar, a
 * esquerda leva um a mais.
 */
const TV_SPLIT = Math.ceil(NAV_ITEMS.length / 2);

export const NAV_LEFT = NAV_ITEMS.slice(0, TV_SPLIT);

export const NAV_RIGHT = NAV_ITEMS.slice(TV_SPLIT);
