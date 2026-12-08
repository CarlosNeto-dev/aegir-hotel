import { HOTEL_ZONE } from "@/app/_shared/lib/data/hotel-info";
import { twoDigits } from "./two-digits";

/*
 * As contas de dia do site, num lugar só. A API manda os dias como texto
 * AAAA-MM-DD; por dentro tudo passa por Date.UTC, porque um Date local
 * mudaria o dia conforme o fuso de quem abre a página.
 */

export const DAY_MS = 24 * 60 * 60 * 1000;

/*
 * O "hoje" do hotel, em AAAA-MM-DD. A API recusa um check-in no passado
 * pelo relógio de Atenas; à noite no Brasil já é o dia seguinte lá, e o
 * dia do navegador deixaria escolher uma data que a API recusa. O "en-CA"
 * é só porque esse formato já sai em AAAA-MM-DD.
 */
export function todayInAthens(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: HOTEL_ZONE }).format(now);
}

/*
 * Os nomes dos meses, fixos aqui e não pelo Intl, para o texto não variar
 * com o navegador. Um lugar só: a reserva e o lembrete do painel usam os
 * mesmos.
 */
export const MONTH_NAMES = [
  "Janeiro",
  "Fevereiro",
  "Março",
  "Abril",
  "Maio",
  "Junho",
  "Julho",
  "Agosto",
  "Setembro",
  "Outubro",
  "Novembro",
  "Dezembro",
] as const;

/* O mês abreviado e minúsculo ("dez"), de 1 a 12. */
export function shortMonth(month: number): string {
  return MONTH_NAMES[month - 1].slice(0, 3).toLowerCase();
}

/* As partes de um dia AAAA-MM-DD como números, sem passar por Date. */
export function dayParts(day: string): { year: number; month: number; date: number } {
  const [year, month, date] = day.split("-").map(Number);
  return { year, month, date };
}

/* AAAA-MM-DD em milissegundos UTC (meia-noite), para somar e contar dias sem fuso. */
export function dayToUtc(day: string): number {
  const { year, month, date } = dayParts(day);
  return Date.UTC(year, month - 1, date);
}

/* O caminho de volta: milissegundos UTC em AAAA-MM-DD. */
export function utcToDay(ms: number): string {
  const date = new Date(ms);
  return `${date.getUTCFullYear()}-${twoDigits(date.getUTCMonth() + 1)}-${twoDigits(date.getUTCDate())}`;
}

/* Quantos dias de from até to (negativo quando to vem antes). */
export function daysBetween(from: string, to: string): number {
  return Math.round((dayToUtc(to) - dayToUtc(from)) / DAY_MS);
}

/* "18 dez": o dia e o mês curto, sem ano. */
export function dayAndMonth(day: string): string {
  const { month, date } = dayParts(day);
  return `${date} ${shortMonth(month)}`;
}

const ISO_DAY = /^(\d{4})-(\d{2})-(\d{2})$/;

/*
 * "2026-12-20" vira "20/12/2026" só trocando as partes de lugar, para o
 * leitor de tela dizer a data inteira. Um valor fora do formato aparece como
 * veio, em vez de virar uma data errada.
 */
export function numericDate(day: string): string {
  const match = ISO_DAY.exec(day);
  if (!match) return day;
  const [, year, month, date] = match;
  return `${date}/${month}/${year}`;
}

/*
 * Quanto falta até um dia, contado no relógio do hotel (today vem de
 * todayInAthens): "Hoje" e "Amanhã" em vez de "Em 0 dias" e "Em 1 dias". O
 * lembrete do painel, o bilhete e o postal da TV dizem a mesma frase.
 */
export function countdownText(day: string, today: string): string {
  const days = daysBetween(today, day);
  if (days <= 0) return "Hoje";
  if (days === 1) return "Amanhã";
  return `Em ${days} dias`;
}
