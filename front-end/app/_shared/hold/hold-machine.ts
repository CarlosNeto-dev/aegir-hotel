/*
 * A máquina do "segure para ...", uma só para as duas pílulas: reservar
 * (HoldButton) e as ações sem volta, excluir a conta e cancelar uma reserva
 * (DangerHoldButton). Segurar enche a pílula; só a pílula cheia envia, e só
 * uma vez: enquanto envia, novos toques não contam. O que muda entre elas é
 * o tempo de segurar (HOLD_MS) e as palavras, que ficam com cada botão.
 */
export type HoldState = "idle" | "holding" | "sending" | "done" | "failed";

/*
 * O que acontece com a pílula: o dedo (press, release), o fim do enchimento
 * (filled), a resposta da API (accepted, refused) e a volta ao repouso (reset).
 */
export type HoldEvent = "press" | "release" | "filled" | "accepted" | "refused" | "reset";

/*
 * Quanto segurar: reservar pede 1,2 s; uma ação sem volta pede mais, para
 * ninguém excluir nem cancelar por um toque comprido.
 */
export const HOLD_MS = { book: 1200, danger: 2000 } as const;

/* Quanto a pílula leva para esvaziar; quanto a recusa fica na pílula. */
export const RELEASE_MS = 300;
export const FAILED_MS = 2600;

/*
 * A tabela de transições. Um evento que não está nela não muda nada: é o que
 * impede, por exemplo, um "filled" atrasado de enviar depois de soltar.
 * O pedido aceito (done) não tem saída: a reserva já existe, a conta já foi.
 */
const NEXT: Record<HoldState, Partial<Record<HoldEvent, HoldState>>> = {
  idle: { press: "holding" },
  holding: { release: "idle", filled: "sending" },
  sending: { accepted: "done", refused: "failed", reset: "idle" },
  done: {},
  failed: { reset: "idle" },
};

/* O reducer do useReducer de cada pílula: só consulta a tabela. */
export function holdReducer(state: HoldState, event: HoldEvent): HoldState {
  return NEXT[state][event] ?? state;
}
