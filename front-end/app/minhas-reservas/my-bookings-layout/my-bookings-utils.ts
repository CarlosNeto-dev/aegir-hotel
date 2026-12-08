import type { Booking, BookingStatus } from "@/app/_shared/lib/api/endpoints/bookings";
import { countdownText, dayAndMonth, dayToUtc, daysBetween } from "@/app/_shared/lib/dates";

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

/*
 * O nome de cada status na tela, o mesmo no bilhete, no postal e na pilha
 * de canceladas da TV. Um status novo da API faz isto deixar de compilar.
 */
export const STATUS_LABELS: Record<BookingStatus, string> = {
  PENDENTE: "Aguardando pagamento",
  CONFIRMADA: "Confirmada",
  CANCELADA: "Cancelada",
};

/* Os dias da semana como no bilhete, começando no domingo (getUTCDay). */
const WEEKDAYS = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"] as const;

/*
 * "2026-12-18" vira { date: "18 dez", weekday: "Sex" }. O dia da semana sai
 * do dia em UTC: lá nenhum fuso nem horário de verão move o dia.
 */
function stayDay(iso: string): StayDay {
  const weekday = WEEKDAYS[new Date(dayToUtc(iso)).getUTCDay()];
  return { date: dayAndMonth(iso), weekday };
}

/* Os dias grandes do bilhete e as noites, a partir das datas da API. */
export function stayDays(booking: Booking): StayDays {
  return {
    checkIn: stayDay(booking.checkIn),
    checkOut: stayDay(booking.checkOut),
    nights: daysBetween(booking.checkIn, booking.checkOut),
  };
}

/*
 * A contagem do bilhete e do postal da TV ("Em 11 dias", "Amanhã", "Hoje"),
 * a mesma frase do lembrete do painel. Só a confirmada que ainda não começou
 * conta os dias: a pendente ainda não é uma viagem certa, e numa estadia em
 * curso ou passada não há o que contar.
 */
export function stayCountdown(booking: Booking, today: string): string | null {
  if (booking.status !== "CONFIRMADA" || booking.checkIn < today) return null;
  return countdownText(booking.checkIn, today);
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
