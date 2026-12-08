/*
 * Os estados do "segure para reservar". Segurar enche a pílula; só a pílula
 * cheia envia, e só uma vez: enquanto envia, novos toques não contam.
 */
export type HoldState = "idle" | "holding" | "sending" | "done" | "failed";

/*
 * O que acontece com a pílula: o dedo (press, release), o fim do enchimento
 * (filled), a resposta da API (accepted, refused) e a volta ao repouso (reset).
 */
export type HoldEvent = "press" | "release" | "filled" | "accepted" | "refused" | "reset";

/* Quanto segurar; quanto a pílula leva para esvaziar; quanto o vermelho fica. */
export const HOLD_MS = 1200;
export const RELEASE_MS = 300;
export const FAILED_MS = 2600;

/*
 * A tabela de transições. Um evento que não está nela não muda nada: é o que
 * impede, por exemplo, um "filled" atrasado de enviar depois de soltar.
 * O sucesso não tem saída, porque a reserva já existe.
 */
const NEXT: Record<HoldState, Partial<Record<HoldEvent, HoldState>>> = {
  idle: { press: "holding" },
  holding: { release: "idle", filled: "sending" },
  sending: { accepted: "done", refused: "failed", reset: "idle" },
  done: {},
  failed: { reset: "idle" },
};

/* O reducer do useReducer da pílula (BookingTab): só consulta a tabela. */
export function holdReducer(state: HoldState, event: HoldEvent): HoldState {
  return NEXT[state][event] ?? state;
}
