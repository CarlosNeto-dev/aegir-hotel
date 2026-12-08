import type { Booking } from "@/app/_shared/lib/api/endpoints/bookings";
import { MONTH_NAMES } from "@/app/_shared/lib/dates";

/* As frases do lembrete: em cima, no meio, embaixo, e a do leitor de tela. */
export type NextStayText = { when: string; title: string; detail: string; label: string };

const DAY_MS = 24 * 60 * 60 * 1000;

/* Um dia AAAA-MM-DD como número e nome do mês, sem passar por Date (fuso). */
function parts(day: string): { date: number; month: number; utc: number } {
  const [year, month, date] = day.split("-").map(Number);
  return { date, month, utc: Date.UTC(year, month - 1, date) };
}

/*
 * "20 → 24 dez" no mesmo mês; "30 dez → 2 jan" quando a saída cai noutro
 * mês. Sem ano: a API só aceita estadias até um ano à frente.
 */
export function shortRange(checkIn: string, checkOut: string): string {
  const start = parts(checkIn);
  const end = parts(checkOut);
  const short = (month: number) => MONTH_NAMES[month - 1].slice(0, 3).toLowerCase();
  if (start.month === end.month) return `${start.date} → ${end.date} ${short(end.month)}`;
  return `${start.date} ${short(start.month)} → ${end.date} ${short(end.month)}`;
}

/* A mesma faixa com os meses por extenso, para o leitor de tela. */
function longRange(checkIn: string, checkOut: string): string {
  const start = parts(checkIn);
  const end = parts(checkOut);
  const long = (month: number) => MONTH_NAMES[month - 1].toLowerCase();
  if (start.month === end.month) return `de ${start.date} a ${end.date} de ${long(end.month)}`;
  return `de ${start.date} de ${long(start.month)} a ${end.date} de ${long(end.month)}`;
}

/*
 * Quanto falta, contado no relógio do hotel (today vem de todayInAthens):
 * "Hoje" e "Amanhã" em vez de "Em 0 dias" e "Em 1 dias".
 */
function countdown(checkIn: string, today: string): string {
  const days = Math.round((parts(checkIn).utc - parts(today).utc) / DAY_MS);
  if (days <= 0) return "Hoje";
  if (days === 1) return "Amanhã";
  return `Em ${days} dias`;
}

/*
 * O texto do lembrete da próxima estadia. Sem preço e sem status: é só para
 * lembrar; o resto está em Minhas reservas.
 */
export function nextStayText(booking: Booking, today: string): NextStayText {
  const when = countdown(booking.checkIn, today);
  const title = booking.accommodation.name;
  const guests = `${booking.guests} ${booking.guests === 1 ? "hóspede" : "hóspedes"}`;

  return {
    when,
    title,
    detail: `${shortRange(booking.checkIn, booking.checkOut)} · ${guests}`,
    label: `Sua próxima estadia: ${title}, ${longRange(booking.checkIn, booking.checkOut)}, ${guests}, ${when.toLowerCase()}`,
  };
}
