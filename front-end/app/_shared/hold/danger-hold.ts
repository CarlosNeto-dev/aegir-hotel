/*
 * Os estados do "segure para ..." das ações sem volta: excluir a conta
 * (cartão 04, #216) e cancelar uma reserva (Minhas reservas). Uma cópia da
 * máquina do "segure para reservar" (acomodacoes/[codigo]/booking-utils/
 * hold-machine), de propósito separada: a ação destrutiva não fica presa ao
 * fluxo de reservar. Segurar enche a pílula; só a pílula cheia envia, e só
 * uma vez. O pedido aceito (done) não tem saída.
 */
export type DangerHoldState = "idle" | "holding" | "sending" | "done" | "failed";

export type DangerHoldEvent = "press" | "release" | "filled" | "accepted" | "refused" | "reset";

/*
 * Quanto segurar (mais que os 1,2 s de reservar: aqui não há volta); quanto
 * a pílula leva para esvaziar; e quanto a recusa fica na pílula.
 */
export const HOLD_MS = 2000;
export const RELEASE_MS = 300;
export const FAILED_MS = 2600;

const NEXT: Record<DangerHoldState, Partial<Record<DangerHoldEvent, DangerHoldState>>> = {
  idle: { press: "holding" },
  holding: { release: "idle", filled: "sending" },
  sending: { accepted: "done", refused: "failed", reset: "idle" },
  done: {},
  failed: { reset: "idle" },
};

/* O reducer da pílula: um evento fora da tabela não muda nada. */
export function dangerHoldReducer(state: DangerHoldState, event: DangerHoldEvent): DangerHoldState {
  return NEXT[state][event] ?? state;
}
