"use client";

import { Fragment, useEffect, useId, useRef, useState, type ReactNode, type TransitionEvent } from "react";
import styles from "./DataCard.module.scss";

/*
 * number e label formam o rótulo ("01 · Nome"); o número é só desenho e fica
 * fora da leitura. titleId vai no título, para o campo do nome usá-lo como
 * rótulo visível (aria-labelledby). subject completa o "Alterar" para o
 * leitor de tela ("Alterar o nome"); aberto, o botão é só "Fechar". status é
 * o retorno de "salvo", que fica no cartão depois que ele fecha. hidden
 * esconde o cartão inteiro (na TV, os outros somem enquanto um está aberto).
 */
type DataCardProps = {
  number: string;
  label: string;
  titleId: string;
  subject: string;
  /* A palavra do botão fechado: "Alterar", ou a ação do cartão ("Excluir", no 04). */
  action?: string;
  /* danger: o cartão 04, separado dos outros e na cor de erro. */
  tone?: "danger";
  value: ReactNode;
  valueKind?: "text" | "dots";
  open: boolean;
  hidden: boolean;
  status: string;
  onToggle: () => void;
  children: ReactNode;
};

/*
 * A folga depois da transição mais longa, quando o transitionend não vem
 * (uma TV que não anima): só então o formulário sai da página.
 */
const CLOSE_SLACK_MS = 150;

/* Uma lista de tempos do CSS ("0.45s, 300ms") em milissegundos. */
function cssTimes(list: string): number[] {
  return list.split(",").map((time) => {
    const value = parseFloat(time);
    if (Number.isNaN(value)) return 0;
    return time.trim().endsWith("ms") ? value : value * 1000;
  });
}

/*
 * Quanto dura o fechamento, lido do próprio CSS do corpo (duração mais
 * atraso de cada propriedade). Com menos movimento o CSS não tem transição,
 * e o resultado é 0: o formulário sai na hora.
 */
function closingTime(element: HTMLElement | null): number {
  if (!element) return 0;
  const style = window.getComputedStyle(element);
  const durations = cssTimes(style.transitionDuration ?? "");
  const delays = cssTimes(style.transitionDelay ?? "");
  return Math.max(0, ...durations.map((duration, index) => duration + (delays[index] ?? 0)));
}

/*
 * Um "canhoto" da página Dados da conta (opção A): o rótulo numerado, o
 * valor de hoje e o "Alterar", que abre o formulário no lugar, embaixo da
 * linha tracejada. É um disclosure (aria-expanded + aria-controls).
 *
 * Nada abre nem fecha seco: o corpo cresce da altura 0 (grid-template-rows
 * 0fr → 1fr, como o NextStay) e o valor recolhe no mesmo tempo. O
 * formulário entra na página ao abrir e sai no fim do fechamento
 * (transitionend, ou o tempo da transição); enquanto fecha, o corpo é inert
 * e aria-hidden, fora do Tab e da leitura. O formulário está na página
 * quando o cartão está aberto (open, já no render que abre, para o foco dele
 * achar o campo) ou ainda fechando (lingering). Nenhum setState no meio do
 * render: o React perdia esse estado no quadro seguinte quando havia um
 * setState à toa na fila (o transitionend repetido), e o formulário sumia
 * do cartão aberto. Cada clique que abre monta um formulário novo (round),
 * então fechar descarta o que não foi salvo, mesmo reabrindo no meio. Ao
 * fechar, se o foco estava lá dentro, ele volta para o "Alterar", para o
 * teclado e o controle remoto não se perderem no começo da página.
 */
export default function DataCard({
  number,
  label,
  titleId,
  subject,
  action = "Alterar",
  tone,
  value,
  valueKind = "text",
  open,
  hidden,
  status,
  onToggle,
  children,
}: DataCardProps) {
  const bodyId = useId();
  const rootRef = useRef<HTMLLIElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const wasOpen = useRef(open);
  const [lingering, setLingering] = useState(open);
  const [expanded, setExpanded] = useState(open);
  const [round, setRound] = useState(0);

  useEffect(() => {
    const closed = wasOpen.current && !open;
    wasOpen.current = open;

    if (open) {
      // Aberto, o formulário fica até o fim do próximo fechamento.
      setLingering(true);
      // Um quadro na altura 0 antes de crescer: sem ele a transição não tem de onde partir.
      const frame = requestAnimationFrame(() => setExpanded(true));
      return () => cancelAnimationFrame(frame);
    }

    if (!closed) return;
    returnFocus();
    setExpanded(false);

    const wait = closingTime(bodyRef.current);
    if (wait === 0) {
      setLingering(false);
      return;
    }
    const timer = window.setTimeout(() => setLingering(false), wait + CLOSE_SLACK_MS);
    return () => window.clearTimeout(timer);
  }, [open]);

  /* Quem abre é sempre o próprio "Alterar": é aqui que a abertura ganha um formulário novo. */
  function toggle() {
    if (!open) setRound((now) => now + 1);
    onToggle();
  }

  /* O foco que estava no formulário (ou caiu no body com o inert) volta ao "Alterar". */
  function returnFocus() {
    const active = document.activeElement;
    if (!active || active === document.body || rootRef.current?.contains(active)) {
      toggleRef.current?.focus();
    }
  }

  /* Fechado de vez: o formulário sai. Só a transição do próprio corpo conta. */
  function settle(event: TransitionEvent<HTMLDivElement>) {
    if (event.target === event.currentTarget && !open) setLingering(false);
  }

  return (
    <li ref={rootRef} className={styles.root} data-open={open || undefined} data-tone={tone} hidden={hidden}>
      <div className={styles.head}>
        <h2 id={titleId} className={styles.label}>
          <span aria-hidden="true">{number} · </span>
          {label}
        </h2>

        <p className={styles.value} data-kind={valueKind} aria-hidden={open || undefined}>
          <span className={styles.valueClip}>{value}</span>
        </p>

        <button
          ref={toggleRef}
          type="button"
          className={styles.toggle}
          aria-expanded={open}
          aria-controls={bodyId}
          data-card-toggle=""
          onClick={toggle}
        >
          {open ? (
            "Fechar"
          ) : (
            <>
              {action} <span className={styles.subject}>{subject}</span>
            </>
          )}
          <span className={styles.chevron} aria-hidden="true" />
        </button>

        <p className={styles.status} role="status">
          {status}
        </p>
      </div>

      {/* Esc fecha sem salvar, como o Fechar. Na TV o Voltar já chega tratado (useCardKeys marca o preventDefault). */}
      <div
        ref={bodyRef}
        id={bodyId}
        className={styles.body}
        data-card-body=""
        data-expanded={expanded || undefined}
        inert={!open}
        aria-hidden={!open || undefined}
        onTransitionEnd={settle}
        onKeyDown={(event) => {
          if (event.key !== "Escape" || event.defaultPrevented) return;
          event.preventDefault();
          onToggle();
        }}
      >
        <div className={styles.clip}>
          <div className={styles.inner}>{(open || lingering) && <Fragment key={round}>{children}</Fragment>}</div>
        </div>
      </div>
    </li>
  );
}
