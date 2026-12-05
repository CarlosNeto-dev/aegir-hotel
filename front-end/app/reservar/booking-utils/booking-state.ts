import type { SuiteView } from "@/app/_shared/lib/data/suite-details";
import { nightsBetween } from "./booking-dates";

/*
 * O que a cápsula guarda da estadia. As datas ficam null até a pessoa
 * escolher: a página nunca chuta datas por ela.
 */
export type Stay = { checkIn: string | null; checkOut: string | null; guests: number };

export type Estimate = { nights: number; total: number };

/*
 * O Next entrega ?suite= como string, lista (quando o parâmetro se repete)
 * ou undefined. A página só quer um código, ou nenhum.
 */
export function firstParam(value: string | string[] | undefined): string | null {
  const first = Array.isArray(value) ? value[0] : value;
  return first ? first : null;
}

/*
 * A suíte do código, ou a primeira do catálogo quando o código falta ou não
 * existe mais: um link antigo ainda abre uma página que serve.
 */
export function resolveSuite(suites: readonly SuiteView[], code: string | null): SuiteView | null {
  return suites.find((suite) => suite.code === code) ?? suites[0] ?? null;
}

/* Dois é o caso mais comum; uma suíte para um começa em um. */
export function initialGuests(capacity: number): number {
  return clampGuests(2, capacity);
}

/* Entre um e a capacidade da API: trocar para uma suíte menor nunca passa dela. */
export function clampGuests(guests: number, capacity: number): number {
  return Math.min(Math.max(guests, 1), Math.max(capacity, 1));
}

/*
 * Põe o dia escolhido no campo, sem nunca deixar a saída antes da chegada.
 * Uma saída que não fica depois da chegada (ou sem chegada) vira a nova
 * chegada; uma chegada na saída ou depois dela limpa a saída. É o jeito dos
 * calendários de hotel: o segundo clique "recomeça" em vez de dar erro.
 */
export function pickDate(stay: Stay, field: "checkIn" | "checkOut", day: string): Stay {
  if (field === "checkOut" && stay.checkIn && nightsBetween(stay.checkIn, day) > 0) {
    return { ...stay, checkOut: day };
  }

  const keepsCheckOut = stay.checkOut !== null && nightsBetween(day, stay.checkOut) > 0;
  return { ...stay, checkIn: day, checkOut: keepsCheckOut ? stay.checkOut : null };
}

/*
 * Noites × diária do catálogo. É uma estimativa: a API grava a diária do
 * catálogo na reserva, então hoje os dois batem, mas o valor que vale é o
 * valor_total que ela devolve ao criar.
 */
export function estimateTotal(stay: Stay, nightlyRate: number): Estimate | null {
  if (!stay.checkIn || !stay.checkOut) return null;

  const nights = nightsBetween(stay.checkIn, stay.checkOut);
  return nights > 0 ? { nights, total: nights * nightlyRate } : null;
}
