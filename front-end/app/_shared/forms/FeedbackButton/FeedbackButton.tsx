"use client";

import { useEffect, useRef } from "react";
import { lessMotion, lightDelay, type FeedbackPhase } from "@/app/_shared/forms/form-feedback";
import styles from "./FeedbackButton.module.scss";

type FeedbackButtonProps = {
  phase: FeedbackPhase;
  label: string;
  busyLabel: string;
  status: string;
  showStatus: boolean;
  blocked?: boolean;
};

/*
 * O botão de envio com retorno. Esperando: um segmento de luz percorre a
 * borda (parado e inteiro com menos movimento). Deu certo: o rótulo some e um
 * check se desenha. Os dois rótulos ocupam a mesma célula, então a largura
 * não muda; o que não vale fica fora da leitura. Embaixo, a linha de status
 * (role="status") já nasce no DOM, para o leitor de tela pegar o texto.
 * aria-disabled (e não disabled): o botão não perde o foco. Quando a luz
 * acende, o raio do canto vira metade da altura medida, para o traço seguir
 * a pílula. blocked marca o envio como indisponível antes de começar (a
 * nova senha que ainda não cumpre a regra): esmaece e fica aria-disabled,
 * mas continua focável, e quem usa o botão decide o que dizer ao enviar.
 */
export default function FeedbackButton({
  phase,
  label,
  busyLabel,
  status,
  showStatus,
  blocked = false,
}: FeedbackButtonProps) {
  const buttonRef = useRef<HTMLButtonElement>(null);
  const lightRef = useRef<SVGRectElement>(null);
  const waiting = phase === "busy" || phase === "success";

  useEffect(() => {
    const button = buttonRef.current;
    if (phase !== "busy" || !button) return;
    const timer = window.setTimeout(() => {
      button.dataset.light = lessMotion() ? "still" : "moving";
      const light = lightRef.current;
      const radius = light?.ownerSVGElement?.getBoundingClientRect().height ?? 0;
      if (light && radius > 0) {
        light.setAttribute("rx", String(radius / 2));
        light.setAttribute("ry", String(radius / 2));
      }
    }, lightDelay());
    return () => {
      window.clearTimeout(timer);
      delete button.dataset.light;
    };
  }, [phase]);

  return (
    <div className={styles.root}>
      <button
        ref={buttonRef}
        type="submit"
        className={styles.button}
        data-phase={phase}
        data-blocked={(blocked && !waiting) || undefined}
        aria-disabled={waiting || blocked || undefined}
      >
        <span className={styles.labels}>
          <span className={styles.label} data-for="idle" aria-hidden={waiting || undefined}>
            {label}
          </span>
          <span className={styles.label} data-for="busy" aria-hidden={!waiting || undefined}>
            {busyLabel}
          </span>
        </span>
        <svg className={styles.ring} aria-hidden="true" focusable="false">
          <rect
            ref={lightRef}
            className={styles.light}
            pathLength={100}
            x="0"
            y="0"
            width="100%"
            height="100%"
            rx="22"
            ry="22"
          />
        </svg>
        <svg className={styles.check} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
          <path pathLength={100} d="M5.6 12.6l4.2 4.2 8.6-9.2" />
        </svg>
      </button>

      <p
        className={styles.status}
        role="status"
        aria-live="polite"
        aria-atomic="true"
        data-show={(showStatus && status) || undefined}
      >
        {status}
      </p>
    </div>
  );
}
