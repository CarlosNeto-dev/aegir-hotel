"use client";

import FeedbackButton from "@/app/_shared/panels/account-panel/FeedbackButton/FeedbackButton";
import type { FeedbackPhase } from "@/app/_shared/panels/account-panel/account-utils/form-feedback";
import styles from "./CardActions.module.scss";

/*
 * error é o que não pertence a um campo (rede, servidor, sessão encerrada).
 * blocked deixa o salvar esmaecido antes de enviar (a nova senha que ainda
 * não cumpre a regra). busyLabel é o que o botão diz enquanto espera: o
 * e-mail não salva nada, só envia o link. tv tira o "Cancelar": na TV quem
 * cancela é o Voltar.
 */
type CardActionsProps = {
  phase: FeedbackPhase;
  label: string;
  busyLabel?: string;
  error?: string;
  blocked?: boolean;
  tv: boolean;
  onCancel: () => void;
};

/*
 * O pé do formulário de um cartão: o mesmo botão de envio da conta
 * (FeedbackButton: a luz na borda enquanto a API responde, o check quando
 * deu certo) e o "Cancelar", que fecha sem salvar. Enquanto envia, o
 * Cancelar fica aria-disabled: o pedido já saiu, e fechar no meio
 * esconderia a resposta.
 */
export default function CardActions({
  phase,
  label,
  busyLabel = "Salvando…",
  error,
  blocked = false,
  tv,
  onCancel,
}: CardActionsProps) {
  const waiting = phase === "busy" || phase === "success";

  return (
    <div className={styles.root}>
      {error && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}

      <div className={styles.buttons}>
        <FeedbackButton
          phase={phase}
          label={label}
          busyLabel={busyLabel}
          status=""
          showStatus={false}
          blocked={blocked}
        />

        {!tv && (
          <button
            type="button"
            className={styles.cancel}
            aria-disabled={waiting || undefined}
            onClick={() => {
              if (!waiting) onCancel();
            }}
          >
            Cancelar
          </button>
        )}
      </div>
    </div>
  );
}
