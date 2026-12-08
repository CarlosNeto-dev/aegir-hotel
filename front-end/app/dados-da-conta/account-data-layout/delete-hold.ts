import type { DangerHoldLabels } from "@/app/_shared/hold/DangerHoldButton/DangerHoldButton";
import { HOLD_MS as HOLD_TIMES } from "@/app/_shared/hold/hold-machine";

/*
 * O "segure para excluir" do cartão 04. A máquina e a pílula são as
 * de _shared/hold, as mesmas do cancelamento de uma reserva; aqui ficam só
 * as palavras e o tempo da despedida.
 */
export { FAILED_MS } from "@/app/_shared/hold/hold-machine";

/* Quanto segurar para excluir: o tempo das ações sem volta. */
export const HOLD_MS = HOLD_TIMES.danger;

/* Quanto o "Conta excluída" fica na tela antes de ir para o início. */
export const FAREWELL_MS = 1400;

export const DELETE_LABELS: DangerHoldLabels = {
  verb: "excluir",
  keeps: "Soltar antes não exclui.",
  sending: "Excluindo…",
  failed: "Não excluída",
  doneTop: "Até logo",
  done: "Conta excluída",
  spokenSending: "Excluindo a conta…",
  spokenDone: "Conta excluída.",
};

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
