import type { Booking } from "@/app/_shared/lib/api/endpoints/bookings";
import { CANCEL_HOURS } from "@/app/_shared/lib/data/hotel-info";
import { MONTH_NAMES } from "@/app/_shared/lib/dates";

/*
 * O prazo de cancelamento, a mesma conta da API (iesp-backend,
 * reservas/domain.py): o check-in é às 15h no fuso do hotel (Europe/Athens)
 * do dia da chegada; o prazo é esse instante menos CANCEL_HOURS horas. A
 * API só aplica o prazo à confirmada (a pendente cancela até começar) e
 * recusa quando agora > prazo (no instante exato ainda pode).
 */
const HOTEL_ZONE = "Europe/Athens";
const CHECK_IN_HOUR = 15;
const HOUR_MS = 60 * 60 * 1000;

const ZONE_PARTS = new Intl.DateTimeFormat("en-US", {
  timeZone: HOTEL_ZONE,
  hourCycle: "h23",
  year: "numeric",
  month: "numeric",
  day: "numeric",
  hour: "numeric",
  minute: "numeric",
  second: "numeric",
});

/* A data e a hora de parede em Atenas num instante, como números. */
function athensParts(at: number): Record<"year" | "month" | "day" | "hour" | "minute" | "second", number> {
  const parts = Object.fromEntries(
    ZONE_PARTS.formatToParts(new Date(at)).map((part) => [part.type, Number(part.value)]),
  );
  return {
    year: parts.year,
    month: parts.month,
    day: parts.day,
    hour: parts.hour,
    minute: parts.minute,
    second: parts.second,
  };
}

/* Quanto Atenas está à frente de UTC nesse instante (2 h no inverno, 3 h no verão). */
function athensOffset(at: number): number {
  const wall = athensParts(at);
  return Date.UTC(wall.year, wall.month - 1, wall.day, wall.hour, wall.minute, wall.second) - at;
}

/*
 * O instante em que o prazo termina, para a chegada "AAAA-MM-DD". As 15h
 * de parede viram um instante com o fuso daquele dia (a segunda volta
 * corrige o palpite perto da troca de horário); as 72 horas são contadas
 * em tempo de verdade, como no Python: perto da troca, o prazo cai às 14h
 * ou às 16h de Atenas.
 */
export function cancelDeadline(checkIn: string): Date {
  const [year, month, day] = checkIn.split("-").map(Number);
  const wall = Date.UTC(year, month - 1, day, CHECK_IN_HOUR);
  const guess = wall - athensOffset(wall);
  const checkInAt = wall - athensOffset(guess);
  return new Date(checkInAt - CANCEL_HOURS * HOUR_MS);
}

/* O prazo passou? Só vale para a confirmada, e só depois do instante exato (agora > prazo). */
export function deadlinePassed(booking: Booking, now: Date = new Date()): boolean {
  if (booking.status !== "CONFIRMADA") return false;
  return now.getTime() > cancelDeadline(booking.checkIn).getTime();
}

/* "17 de dezembro, às 15h", no relógio do hotel. */
export function deadlineLabel(deadline: Date): string {
  const wall = athensParts(deadline.getTime());
  return `${wall.day} de ${MONTH_NAMES[wall.month - 1].toLowerCase()}, às ${wall.hour}h`;
}

/*
 * A frase embaixo da pílula: o que acontece ao cancelar. Na confirmada, até
 * quando o valor volta (decisão do Neto na revisão do #178, agora com a
 * data); na pendente, que não há o que devolver.
 */
export function cancelNote(booking: Booking): string {
  if (booking.status !== "CONFIRMADA") return "Ainda não foi paga: não há valor a reembolsar.";
  return `Cancelando até ${deadlineLabel(cancelDeadline(booking.checkIn))}, o valor total é reembolsado.`;
}

/* A frase que fica no lugar da pílula quando o prazo já passou. */
export function closedNote(booking: Booking): string {
  return `O prazo para cancelar terminou em ${deadlineLabel(cancelDeadline(booking.checkIn))}.`;
}
