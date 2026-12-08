/*
 * As contas de data da reserva, só com strings AAAA-MM-DD (dia) e AAAA-MM
 * (mês), como a API manda. A leitura e a volta dos dias moram em
 * lib/dates.ts, com as outras telas.
 */

import {
  DAY_MS,
  dayAndMonth,
  dayParts,
  daysBetween,
  dayToUtc,
  MONTH_NAMES,
  utcToDay,
} from "@/app/_shared/lib/dates";

/* O mês (AAAA-MM) de um dia. */
export function monthOf(day: string): string {
  return day.slice(0, 7);
}

/* O dia delta dias depois (ou antes, com delta negativo), sem fuso. */
export function addDays(day: string, delta: number): string {
  return utcToDay(dayToUtc(day) + delta * DAY_MS);
}

/* O Date.UTC aceita mês 12 ou -1 e acerta o ano sozinho. */
export function shiftMonth(month: string, delta: number): string {
  const [year, index] = month.split("-").map(Number);
  return utcToDay(Date.UTC(year, index - 1 + delta, 1)).slice(0, 7);
}

/*
 * Os dias do mês na ordem da grade do calendário, com a semana começando no
 * domingo. Os nulls de antes do dia 1 ocupam as casas vazias; não há
 * enchimento no fim, porque a grade quebra as linhas sozinha.
 */
export function monthGrid(month: string): (string | null)[] {
  const first = `${month}-01`;
  const blanks = new Date(dayToUtc(first)).getUTCDay();
  const days: string[] = [];

  for (let day = first; monthOf(day) === month; day = addDays(day, 1)) days.push(day);

  return [...Array<null>(blanks).fill(null), ...days];
}

/* As noites da estadia; zero quando a saída não fica depois da chegada. */
export function nightsBetween(checkIn: string, checkOut: string): number {
  return Math.max(0, daysBetween(checkIn, checkOut));
}

/* "20 dez 2026": o formato curto da cápsula, onde o espaço é pouco. */
export function formatShortDate(day: string): string {
  return `${dayAndMonth(day)} ${dayParts(day).year}`;
}

/*
 * O campo "Datas" (cápsula, folha do celular e painel da TV): as duas pontas
 * numa linha só. No mesmo ano o ano aparece uma vez, no fim. O label é o que
 * o leitor de tela diz, com as datas inteiras.
 */
export function formatStayRange(stay: { checkIn: string | null; checkOut: string | null }): {
  text: string;
  label: string;
} {
  const { checkIn, checkOut } = stay;
  if (!checkIn) return { text: "Escolher", label: "Datas: escolher" };

  const start = formatShortDate(checkIn);
  const startNoYear = start.slice(0, start.lastIndexOf(" "));
  if (!checkOut) return { text: `${startNoYear} → saída`, label: `Datas: chegada ${start}, falta a saída` };

  const end = formatShortDate(checkOut);
  const sameYear = checkIn.slice(0, 4) === checkOut.slice(0, 4);
  return { text: `${sameYear ? startNoYear : start} → ${end}`, label: `Datas: ${start} a ${end}` };
}

/* "Dezembro 2026": o título do calendário. */
export function formatMonth(month: string): string {
  const [year, index] = month.split("-").map(Number);
  return `${MONTH_NAMES[index - 1]} ${year}`;
}
