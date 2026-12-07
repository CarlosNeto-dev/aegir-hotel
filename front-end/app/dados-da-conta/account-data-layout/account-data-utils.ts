import { MONTH_NAMES } from "@/app/_shared/lib/dates";

/*
 * Os cartões da página, na ordem da tela, numerados em sequência: hoje 01
 * Nome e 02 Senha. Quando o e-mail entrar (#215), ele vira o 02 e a senha
 * passa a 03; "Excluir conta" (#216) vem por último.
 */
export type CardId = "name" | "password";

/*
 * O estado de um cartão vem da página, que deixa um aberto por vez. hidden
 * é a TV escondendo este enquanto outro está aberto; tv tira o "Mostrar" e
 * o "Cancelar" (na TV quem cancela é o Voltar).
 */
export type CardProps = {
  open: boolean;
  hidden: boolean;
  tv: boolean;
  onOpenChange: (open: boolean) => void;
};

/* Uma tecla da dica do rodapé da TV e o que ela faz. */
export type KeyHint = { keys: string; action: string };

/*
 * A dica de teclas da TV (protótipo A, "Canhotos"): com tudo fechado, as
 * setas andam entre os cartões; com um aberto, entre os campos dele, e o
 * Voltar fecha sem salvar.
 */
export const TV_HINTS: Record<"closed" | "open", readonly KeyHint[]> = {
  closed: [
    { keys: "▲ ▼", action: "dados" },
    { keys: "OK", action: "abrir" },
    { keys: "Voltar", action: "início" },
  ],
  open: [
    { keys: "▲ ▼", action: "campos" },
    { keys: "OK", action: "digitar" },
    { keys: "Voltar", action: "fechar sem salvar" },
  ],
};

/*
 * "Hóspede desde março de 2025", do instante do cadastro. O mês é o do
 * relógio do hotel (Atenas), como o resto do site; o "en-CA" é só porque
 * esse formato já sai em AAAA-MM. Uma data que não se lê devolve null, e a
 * linha some em vez de mostrar "NaN".
 */
export function guestSince(createdAt: string): string | null {
  const date = new Date(createdAt);
  if (Number.isNaN(date.getTime())) return null;

  const [year, month] = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Athens",
    year: "numeric",
    month: "2-digit",
  })
    .format(date)
    .split("-");
  const name = MONTH_NAMES[Number(month) - 1];
  if (!name) return null;

  return `Hóspede desde ${name.toLowerCase()} de ${year}`;
}
