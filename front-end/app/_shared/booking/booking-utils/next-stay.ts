import type { Booking } from "@/app/_shared/lib/api/endpoints/bookings";
import { plural } from "@/app/_shared/lib/data/number-words";
import { countdownText, dayAndMonth, dayParts, MONTH_NAMES, shortMonth } from "@/app/_shared/lib/dates";

/* As frases do lembrete: em cima, no meio, embaixo, e a do leitor de tela. */
export type NextStayText = { when: string; title: string; detail: string; label: string };

/*
 * "20 → 24 dez" no mesmo mês; "30 dez → 2 jan" quando a saída cai noutro
 * mês. Sem ano: a API só aceita estadias até um ano à frente.
 */
export function shortRange(checkIn: string, checkOut: string): string {
  const start = dayParts(checkIn);
  const end = dayParts(checkOut);
  if (start.month === end.month) return `${start.date} → ${end.date} ${shortMonth(end.month)}`;
  return `${dayAndMonth(checkIn)} → ${dayAndMonth(checkOut)}`;
}

/* A mesma faixa com os meses por extenso, para o leitor de tela. */
function longRange(checkIn: string, checkOut: string): string {
  const start = dayParts(checkIn);
  const end = dayParts(checkOut);
  const long = (month: number) => MONTH_NAMES[month - 1].toLowerCase();
  if (start.month === end.month) return `de ${start.date} a ${end.date} de ${long(end.month)}`;
  return `de ${start.date} de ${long(start.month)} a ${end.date} de ${long(end.month)}`;
}

/*
 * O texto do lembrete da próxima estadia. Sem preço e sem status: é só para
 * lembrar; o resto está em Minhas reservas. A contagem é countdownText, a
 * mesma do bilhete e do postal da TV.
 */
export function nextStayText(booking: Booking, today: string): NextStayText {
  const when = countdownText(booking.checkIn, today);
  const title = booking.accommodation.name;
  const guests = plural(booking.guests, "hóspede", "hóspedes");

  return {
    when,
    title,
    detail: `${shortRange(booking.checkIn, booking.checkOut)} · ${guests}`,
    label: `Sua próxima estadia: ${title}, ${longRange(booking.checkIn, booking.checkOut)}, ${guests}, ${when.toLowerCase()}`,
  };
}
