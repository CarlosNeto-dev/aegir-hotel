import { addDays, monthGrid, monthOf, shiftMonth } from "./booking-dates";

/* Quanto cada seta anda, em dias, na grade de 7 colunas. */
const STEPS: Record<string, number> = {
  ArrowLeft: -1,
  ArrowRight: 1,
  ArrowUp: -7,
  ArrowDown: 7,
};

/* 0 = domingo, a primeira coluna da grade. */
function weekdayOf(day: string): number {
  return new Date(`${day}T00:00:00Z`).getUTCDay();
}

/*
 * O mesmo dia no mês vizinho. Um 31 que não existe lá vira o último dia
 * daquele mês, como no padrão do WAI-ARIA para o seletor de datas.
 */
function sameDayIn(day: string, delta: number): string {
  const month = shiftMonth(monthOf(day), delta);
  const last = monthGrid(month).at(-1) as string;
  return `${month}-${day.slice(8) < last.slice(8) ? day.slice(8) : last.slice(8)}`;
}

/*
 * Para qual dia o foco vai quando a pessoa aperta uma tecla na grade do
 * calendário (padrão Date Picker Dialog do WAI-ARIA APG). null quando a
 * tecla não move o foco, e o componente deixa ela seguir o caminho normal.
 */
export function keyTarget(day: string, key: string): string | null {
  if (key in STEPS) return addDays(day, STEPS[key]);
  if (key === "Home") return addDays(day, -weekdayOf(day));
  if (key === "End") return addDays(day, 6 - weekdayOf(day));
  if (key === "PageUp") return sameDayIn(day, -1);
  if (key === "PageDown") return sameDayIn(day, 1);
  return null;
}
