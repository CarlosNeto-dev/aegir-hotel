import type { Booking, BookingStatus } from "@/app/_shared/lib/api/endpoints/bookings";
import { MONTH_NAMES } from "@/app/_shared/lib/dates";

/* Um dia do bilhete: "18 dez" em letra grande e "Sex" embaixo. */
export type StayDay = { date: string; weekday: string };

/* A chegada, a saída e as noites entre elas. */
export type StayDays = { checkIn: StayDay; checkOut: StayDay; nights: number };

/* As reservas da página, por momento: a pagar, a caminho, passadas e canceladas. */
export type BookingGroups = {
  toPay: Booking[];
  upcoming: Booking[];
  past: Booking[];
  cancelled: Booking[];
};

/* O nome de cada status na tela. Um status novo da API faz isto deixar de compilar. */
export const STATUS_LABELS: Record<BookingStatus, string> = {
  PENDENTE: "Pendente",
  CONFIRMADA: "Confirmada",
  CANCELADA: "Cancelada",
};

const ISO_DAY = /^(\d{4})-(\d{2})-(\d{2})$/;

/* Os dias da semana como no bilhete, começando no domingo (getUTCDay). */
const WEEKDAYS = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"] as const;

const DAY_MS = 24 * 60 * 60 * 1000;

/*
 * O meio-dia em UTC de um dia "AAAA-MM-DD". Só serve para contar e achar o
 * dia da semana: em UTC nenhum fuso nem horário de verão move o dia.
 */
function utcDay(iso: string): number {
  const [year, month, day] = iso.split("-").map(Number);
  return Date.UTC(year, month - 1, day, 12);
}

/* "2026-12-18" vira { date: "18 dez", weekday: "Sex" }. */
function stayDay(iso: string): StayDay {
  const [, month, day] = iso.split("-").map(Number);
  const weekday = WEEKDAYS[new Date(utcDay(iso)).getUTCDay()];
  return { date: `${day} ${MONTH_NAMES[month - 1].slice(0, 3).toLowerCase()}`, weekday };
}

/*
 * "2026-12-20" vira "20/12/2026" só trocando as partes de lugar. Nada de
 * Date: um dia de calendário não tem fuso, e new Date("2026-12-20") seria
 * meia-noite em UTC, o dia 19 à noite no Brasil. Um valor fora do formato
 * aparece como veio, em vez de virar uma data errada.
 */
export function formatDay(iso: string): string {
  const match = ISO_DAY.exec(iso);
  if (!match) return iso;
  const [, year, month, day] = match;
  return `${day}/${month}/${year}`;
}

/* "1 noite", "6 noites", "2 canceladas": o singular só para 1. */
export function plural(count: number, one: string, many: string): string {
  return `${count} ${count === 1 ? one : many}`;
}

/* Os dias grandes do bilhete e as noites, a partir das datas da API. */
export function stayDays(booking: Booking): StayDays {
  return {
    checkIn: stayDay(booking.checkIn),
    checkOut: stayDay(booking.checkOut),
    nights: Math.round((utcDay(booking.checkOut) - utcDay(booking.checkIn)) / DAY_MS),
  };
}

/*
 * A contagem do postal da TV. Só a confirmada que ainda não começou conta
 * os dias, como no bilhete: a pendente ainda não é uma viagem certa, e numa
 * estadia em curso ou passada "faltam" não faz sentido.
 */
export function postcardWhen(booking: Booking, today: string): string | null {
  if (booking.status !== "CONFIRMADA" || booking.checkIn < today) return null;

  const days = Math.round((utcDay(booking.checkIn) - utcDay(today)) / DAY_MS);
  if (days === 0) return "Hoje";
  if (days === 1) return "Amanhã";
  return `Faltam ${days} dias`;
}

/*
 * Separa as reservas carregadas nos grupos da página. A da capa (nextId) sai
 * de todos, para não aparecer duas vezes, mesmo quando "Carregar mais" a
 * traz. Uma estadia só passou quando o check-out ficou antes de hoje: quem
 * está hospedado agora continua entre as próximas. As datas "AAAA-MM-DD" se
 * comparam como texto, sem Date, para nenhum fuso mudar o dia.
 */
export function groupBookings(
  list: readonly Booking[],
  nextId: string | null,
  today: string,
): BookingGroups {
  const groups: BookingGroups = { toPay: [], upcoming: [], past: [], cancelled: [] };

  for (const booking of list) {
    if (booking.id === nextId) continue;
    if (booking.status === "CANCELADA") groups.cancelled.push(booking);
    else if (booking.checkOut < today) groups.past.push(booking);
    else if (booking.status === "PENDENTE") groups.toPay.push(booking);
    else groups.upcoming.push(booking);
  }

  groups.upcoming.sort((a, b) => a.checkIn.localeCompare(b.checkIn));
  groups.past.sort((a, b) => b.checkOut.localeCompare(a.checkOut));

  return groups;
}
