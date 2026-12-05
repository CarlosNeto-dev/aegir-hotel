import type { BookingStatus } from "@/app/_shared/lib/api/endpoints/bookings";

/* O nome de cada status na tela. Um status novo da API faz isto deixar de compilar. */
export const STATUS_LABELS: Record<BookingStatus, string> = {
  PENDENTE: "Pendente",
  CONFIRMADA: "Confirmada",
  CANCELADA: "Cancelada",
  CHECK_IN_REALIZADO: "Check-in realizado",
  CHECK_OUT_REALIZADO: "Check-out realizado",
};

const ISO_DAY = /^(\d{4})-(\d{2})-(\d{2})$/;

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
