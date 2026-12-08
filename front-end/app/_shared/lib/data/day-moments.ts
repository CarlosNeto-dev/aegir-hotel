import { twoDigits } from "@/app/_shared/lib/two-digits";
import type { PlaceId } from "./places";

/* Um momento do dia no hotel: a hora, o lugar, a foto e o texto que o contam. */
export type DayMoment = {
  /* Em horas, com fração para os minutos: 19.5 é 19h30. */
  hour: number;
  placeId: PlaceId;
  photo: string;
  where: string;
  title: string;
  text: string;
  /* O momento em que o sol entra no mar: ganha o selo "Pôr do sol". */
  sunset?: boolean;
};

/* Os momentos em ordem de hora: o primeiro e o último marcam DAY_START e DAY_END. */
export const DAY_MOMENTS: readonly DayMoment[] = [
  {
    hour: 8,
    placeId: "all-day",
    photo: "all-day-terrace",
    where: "Restaurante do dia",
    title: "Café debaixo da pérgola",
    text: "Pão da casa, figos, iogurte e mel no balcão de pedra, com a enseada ao fundo.",
  },
  {
    hour: 10,
    placeId: "pool",
    photo: "main-pool",
    where: "Piscina principal",
    title: "A água que termina no mar",
    text: "Um mergulho na borda infinita, lá no alto, antes de descer para a enseada.",
  },
  {
    hour: 12,
    placeId: "beach-club",
    photo: "beach-club",
    where: "Beach Club da Enseada",
    title: "Almoço com o pé na areia",
    text: "Peixe do dia na grelha, debaixo da pérgola, e um mergulho entre um prato e outro.",
  },
  {
    hour: 15,
    placeId: "spa",
    photo: "thermal-spa",
    where: "Spa Termal",
    title: "Água morna dentro da rocha",
    text: "A hora mais quente do dia passa na piscina termal, com o mar na abertura da pedra.",
  },
  {
    hour: 17,
    placeId: "casa-do-mar",
    photo: "casa-do-mar",
    where: "Casa do Mar",
    title: "O fundo da enseada, atrás do vidro",
    text: "A bióloga mostra a pradaria de posidônia e os cardumes que passam pela janela.",
  },
  {
    hour: 19.5,
    placeId: "lookout",
    photo: "pergola-lookout",
    where: "Mirante",
    title: "O sol entra no mar",
    text: "Um drink no Bar do Pôr do Sol, enquanto os terraços acendem na encosta.",
    sunset: true,
  },
  {
    hour: 21,
    placeId: "restaurant",
    photo: "signature-restaurant",
    where: "Restaurante de assinatura",
    title: "Jantar à luz de velas",
    text: "Toalha de linho, cozinha egeia e o último brilho do céu sobre a água.",
  },
];

/* O dia vai do primeiro ao último momento: trocar um momento muda a régua junto. */
export const DAY_START = DAY_MOMENTS[0].hour;

export const DAY_END = DAY_MOMENTS[DAY_MOMENTS.length - 1].hour;

/* 8 → "08h"; 19.5 → "19h30". */
export function formatHour(hour: number): string {
  const whole = Math.floor(hour);
  const minutes = Math.round((hour - whole) * 60);
  return `${twoDigits(whole)}h${minutes ? twoDigits(minutes) : ""}`;
}
