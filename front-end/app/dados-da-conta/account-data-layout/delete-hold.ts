/*
 * Os estados do "segure para excluir" (cartão 04). Uma cópia da máquina do
 * "segure para reservar" (acomodacoes/[codigo]/booking-utils/hold-machine),
 * de propósito separada: a ação destrutiva não fica presa ao fluxo de
 * reservar (#216). Segurar enche a pílula; só a pílula cheia envia, e só
 * uma vez. A conta excluída (done) não tem saída.
 */
export type DeleteHoldState = "idle" | "holding" | "sending" | "done" | "failed";

export type DeleteHoldEvent = "press" | "release" | "filled" | "accepted" | "refused" | "reset";

/*
 * Quanto segurar (mais que os 1,2 s de reservar: aqui não há volta); quanto
 * a pílula leva para esvaziar; quanto a recusa fica na pílula; e quanto o
 * "Conta excluída" fica na tela antes de ir para o início.
 */
export const HOLD_MS = 2000;
export const RELEASE_MS = 300;
export const FAILED_MS = 2600;
export const FAREWELL_MS = 1400;

const NEXT: Record<DeleteHoldState, Partial<Record<DeleteHoldEvent, DeleteHoldState>>> = {
  idle: { press: "holding" },
  holding: { release: "idle", filled: "sending" },
  sending: { accepted: "done", refused: "failed", reset: "idle" },
  done: {},
  failed: { reset: "idle" },
};

/* O reducer da pílula: um evento fora da tabela não muda nada. */
export function deleteHoldReducer(state: DeleteHoldState, event: DeleteHoldEvent): DeleteHoldState {
  return NEXT[state][event] ?? state;
}

/*
 * O aviso das reservas não pagas, que a API cancela junto com a conta. A
 * contagem vem da lista de reservas que o site já busca; sem nenhuma, a
 * frase não aparece.
 */
export function pendingNotice(count: number): string | null {
  if (count <= 0) return null;
  if (count === 1) return "Você tem 1 reserva não paga; ela será cancelada.";
  return `Você tem ${count} reservas não pagas; elas serão canceladas.`;
}
