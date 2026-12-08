import type { SuiteView } from "@/app/_shared/lib/data/suite-details";
import { addDays, nightsBetween } from "./booking-dates";

/*
 * O que a cápsula guarda da estadia. As datas ficam null até a pessoa
 * escolher: a página nunca chuta datas por ela.
 */
export type Stay = { checkIn: string | null; checkOut: string | null; guests: number };

/* A estimativa da estadia: as noites e o total delas pela diária. */
export type Estimate = { nights: number; total: number };

/* Até um ano de antecedência e até 30 noites: fora disso, o dia fica apagado. */
export const MAX_ADVANCE_DAYS = 365;
export const MAX_NIGHTS = 30;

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
 * O passo do calendário único (o campo "Datas") depois de um toque. Da
 * chegada vai sempre para a saída, mesmo com a saída antiga guardada, para
 * quem só mudou a chegada confirmar a saída. Na saída, fecha (null) só quando
 * o dia virou de fato a saída: um dia antes da chegada vira a nova chegada
 * (pickDate), e o calendário segue esperando a saída.
 */
export function nextDateStep(step: "checkIn" | "checkOut", day: string, next: Stay): "checkIn" | "checkOut" | null {
  if (step === "checkOut" && next.checkOut === day) return null;
  return "checkOut";
}

/*
 * Se o dia não pode ser escolhido naquele campo. Uma saída sem chegada vira
 * chegada no pickDate, então ela segue a regra da chegada; com chegada, a
 * saída só vai até MAX_NIGHTS noites depois dela.
 */
export function dayDisabled(
  field: "checkIn" | "checkOut",
  day: string,
  stay: Stay,
  today: string,
): boolean {
  if (day < today || day > addDays(today, MAX_ADVANCE_DAYS)) return true;
  if (field === "checkOut" && stay.checkIn && day > stay.checkIn) {
    return nightsBetween(stay.checkIn, day) > MAX_NIGHTS;
  }
  return false;
}

/*
 * A única regra de "dá para reservar": chegada válida, saída depois dela até
 * MAX_NIGHTS noites, e hóspedes entre um e a capacidade. A API confere de
 * novo; aqui é para a aba só aparecer quando o pedido faz sentido.
 */
export function canBook(stay: Stay, capacity: number, today: string): boolean {
  const { checkIn, checkOut, guests } = stay;
  if (!checkIn || !checkOut) return false;
  if (guests < 1 || guests > capacity) return false;
  if (dayDisabled("checkIn", checkIn, stay, today)) return false;

  const nights = nightsBetween(checkIn, checkOut);
  return nights > 0 && nights <= MAX_NIGHTS;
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
