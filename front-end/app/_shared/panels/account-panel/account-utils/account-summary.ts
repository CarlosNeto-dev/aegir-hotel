/*
 * As estadias de uma conta, contadas pela data: as que ainda vão acontecer e
 * as que já passaram.
 */
export type StayCounts = { upcoming: number; past: number };

/* Um número e a palavra no singular ou no plural ("1 próxima", "2 passadas"). */
function counted(count: number, singular: string, plural: string): string {
  return `${count} ${count === 1 ? singular : plural}`;
}

/*
 * A linha pequena do card "Suas estadias". Só aparece quando a pessoa tem
 * estadia: sem nenhuma (ou sem a lista da API), devolve null e o card mostra
 * só o título, sem inventar número.
 */
export function staySummary(counts: StayCounts | null): string | null {
  if (!counts) return null;

  const parts: string[] = [];
  if (counts.upcoming > 0) parts.push(counted(counts.upcoming, "próxima", "próximas"));
  if (counts.past > 0) parts.push(counted(counts.past, "passada", "passadas"));

  return parts.length > 0 ? parts.join(" · ") : null;
}

/* A linha pequena do card "Pagamentos feitos", com a mesma regra: só com pagamento. */
export function paymentSummary(paid: number | null): string | null {
  if (!paid || paid <= 0) return null;
  return `${counted(paid, "pago", "pagos")} · ver recibos`;
}
