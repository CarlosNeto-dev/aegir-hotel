/*
 * O "hoje" do hotel, em AAAA-MM-DD. A API recusa um check-in no passado
 * pelo relógio de Atenas; à noite no Brasil já é o dia seguinte lá, e o
 * dia do navegador deixaria escolher uma data que a API recusa. O "en-CA"
 * é só porque esse formato já sai em AAAA-MM-DD.
 */
export function todayInAthens(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Athens" }).format(now);
}

/*
 * Os nomes dos meses, fixos aqui e não pelo Intl, para o texto não variar
 * com o navegador. Um lugar só: a reserva e o lembrete do painel usam os
 * mesmos.
 */
export const MONTH_NAMES = [
  "Janeiro",
  "Fevereiro",
  "Março",
  "Abril",
  "Maio",
  "Junho",
  "Julho",
  "Agosto",
  "Setembro",
  "Outubro",
  "Novembro",
  "Dezembro",
] as const;
