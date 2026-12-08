"use client";

import { useEffect, useId, useRef, type KeyboardEvent, type PointerEvent, type RefObject } from "react";
import { HOLD_MS, RELEASE_MS, type HoldEvent, type HoldState } from "@/app/_shared/hold/hold-machine";
import { CONFIRM_MS, useConfirmClick } from "@/app/_shared/hold/useConfirmClick";
import styles from "./DangerHoldButton.module.scss";

/*
 * As palavras de cada ação sem volta. "verb" entra em "Segure para …";
 * "keeps" fecha a explicação do gesto ("Soltar antes não …"). As outras são
 * a camada cheia (enviando, aceito, recusado) e o que o leitor de tela ouve.
 */
export type DangerHoldLabels = {
  verb: string;
  keeps: string;
  sending: string;
  failed: string;
  doneTop: string;
  done: string;
  spokenSending: string;
  spokenDone: string;
};

type DangerHoldButtonProps = {
  state: HoldState;
  dispatch: (event: HoldEvent) => void;
  tv: boolean;
  labels: DangerHoldLabels;
  onFilled: () => void;
  /* Antes de segurar: false não começa (a senha vazia, por exemplo). */
  canStart?: () => boolean;
  /* De qual coisa se trata, quando a página tem várias pílulas (a suíte e as datas). */
  context?: string;
  /* Outro texto que explica a pílula (o prazo do reembolso, por exemplo). */
  describedBy?: string;
  /* O botão, para quem precisa pôr o foco nele (as setas da TV). */
  pillRef?: RefObject<HTMLButtonElement | null>;
};

type PillText = { top: string; big: string; icon: string };

const SECONDS = HOLD_MS.danger / 1000;

/* Abaixo disso, soltar foi um toque, não uma tentativa de segurar. */
const TAP = 0.08;

function isHoldKey(key: string): boolean {
  return key === "Enter" || key === " ";
}

/* O texto da camada cheia em cada fim: enviando, aceito ou recusado. */
function fullText(state: "sending" | "done" | "failed", labels: DangerHoldLabels): PillText {
  if (state === "sending") return { top: "Sem volta", big: labels.sending, icon: "•" };
  if (state === "done") return { top: labels.doneTop, big: labels.done, icon: "✓" };
  return { top: labels.failed, big: "Veja o aviso", icon: "!" };
}

/* O que o leitor de tela ouve em cada estado; a recusa já tem o alerta da página. */
function spokenText(state: HoldState, labels: DangerHoldLabels, confirming: boolean): string {
  if (confirming) return `Toque de novo em até ${CONFIRM_MS / 1000} segundos para ${labels.verb}.`;
  if (state === "holding") return "Segurando… Solte para desistir.";
  if (state === "sending") return labels.spokenSending;
  if (state === "done") return labels.spokenDone;
  return "";
}

/*
 * A pílula "segure para …" das ações sem volta: excluir a conta e cancelar
 * uma reserva. Uma cópia do HoldButton de reservar (_shared/booking/
 * HoldButton), na cor de erro e sem o "caminho" depois do
 * sucesso. O de reservar não muda: uma ação destrutiva não fica presa ao
 * fluxo de reservar.
 *
 * Segurar (dedo, mouse, Enter, Espaço ou o OK da TV) faz a camada vermelha
 * nascer do círculo e cobrir a pílula em HOLD_MS.danger; cheia, ela avisa
 * (onFilled) e quem usa envia. Soltar antes esvazia em RELEASE_MS, e um
 * toque rápido balança o círculo. O progresso mora numa variável CSS (--p)
 * escrita a cada quadro; o fim é um setTimeout, exato mesmo com a aba em
 * segundo plano. O gesto é explicado (aria-describedby) e cada passo é
 * anunciado numa região de status que já existe na página.
 *
 * Quem não consegue segurar (leitor de tela, voz, acionador) manda só um
 * clique: ele pede confirmação ("Toque de novo"), e o segundo clique, em
 * até CONFIRM_MS, faz o mesmo que a pílula cheia (useConfirmClick).
 */
export default function DangerHoldButton({
  state,
  dispatch,
  tv,
  labels,
  onFilled,
  canStart = () => true,
  context,
  describedBy,
  pillRef,
}: DangerHoldButtonProps) {
  const hintId = useId();
  const own = useRef<HTMLButtonElement>(null);
  const button = pillRef ?? own;
  const holding = useRef(false);
  const progress = useRef(0);
  const startedAt = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const frame = useRef(0);
  const confirm = useConfirmClick();

  const isFull = state === "sending" || state === "done" || state === "failed";
  const confirming = confirm.confirming && state === "idle";
  const rest: PillText = {
    top: "Sem volta",
    big: confirming ? "Toque de novo" : tv ? `Segure OK para ${labels.verb}` : `Segure para ${labels.verb}`,
    icon: "›",
  };
  const shown = isFull ? fullText(state, labels) : rest;
  const hint = tv
    ? `Segure OK por ${SECONDS} segundos. ${labels.keeps}`
    : `Segure o botão, ou Enter ou Espaço, por ${SECONDS} segundos. ${labels.keeps}`;
  /*
   * O nome começa pelo que se vê, para o controle por voz achar o botão pelo
   * texto da tela; confirmando, diz também o que o segundo toque faz.
   */
  const name = confirming ? `${rest.top}. ${rest.big} para ${labels.verb}` : context ? shown.big : undefined;

  /* De volta ao repouso (depois da recusa) com a pílula cheia: ela esvazia de uma vez. */
  useEffect(() => {
    if (state === "idle" && !holding.current && progress.current === 1) paint(0);
  }, [state]);

  useEffect(
    () => () => {
      clearTimeout(timer.current);
      cancelAnimationFrame(frame.current);
    },
    [],
  );

  function paint(value: number): void {
    progress.current = value;
    button.current?.style.setProperty("--p", String(value));
  }

  function grow(): void {
    paint(Math.min((performance.now() - startedAt.current) / HOLD_MS.danger, 1));
    if (holding.current) frame.current = requestAnimationFrame(grow);
  }

  function fill(): void {
    holding.current = false;
    cancelAnimationFrame(frame.current);
    paint(1);
    dispatch("filled");
    onFilled();
  }

  /* Começa do ponto onde a pílula está (ela pode ainda estar esvaziando). */
  function press(): void {
    if (state !== "idle" || holding.current || !canStart()) return;

    confirm.disarm();
    holding.current = true;
    cancelAnimationFrame(frame.current);
    startedAt.current = performance.now() - progress.current * HOLD_MS.danger;
    timer.current = setTimeout(fill, HOLD_MS.danger * (1 - progress.current));
    dispatch("press");
    frame.current = requestAnimationFrame(grow);
  }

  function shrink(from: number, at: number): void {
    const value = Math.max(from - (performance.now() - at) / RELEASE_MS, 0);
    paint(value);
    if (value > 0) frame.current = requestAnimationFrame(() => shrink(from, at));
  }

  function release(): void {
    if (!holding.current) return;

    holding.current = false;
    clearTimeout(timer.current);
    cancelAnimationFrame(frame.current);
    const from = Math.min((performance.now() - startedAt.current) / HOLD_MS.danger, 1);
    if (from < TAP) nudge();
    dispatch("release");
    shrink(from, performance.now());
  }

  function nudge(): void {
    const node = button.current;
    if (!node) return;
    node.removeAttribute("data-nudge");
    void node.offsetWidth;
    node.setAttribute("data-nudge", "");
  }

  function handlePointerDown(event: PointerEvent<HTMLButtonElement>): void {
    if (event.button !== 0) return;
    confirm.markGesture();
    try {
      event.currentTarget.setPointerCapture?.(event.pointerId);
    } catch {}
    press();
  }

  function handlePointerUp(): void {
    confirm.markGesture();
    release();
  }

  /* A repetição da tecla presa não recomeça a segurar. */
  function handleKeyDown(event: KeyboardEvent): void {
    if (!isHoldKey(event.key)) return;
    confirm.markGesture();
    event.preventDefault();
    if (!event.repeat) press();
  }

  function handleKeyUp(event: KeyboardEvent): void {
    if (!isHoldKey(event.key)) return;
    confirm.markGesture();
    release();
  }

  /*
   * O clique sem aperto nosso antes: o primeiro pede confirmação; o segundo
   * enche a pílula de uma vez e envia, como quem segurou até o fim.
   */
  function handleClick(): void {
    if (state !== "idle" || holding.current) return;
    if (!confirm.click(canStart)) return;
    dispatch("press");
    fill();
  }

  return (
    <div className={styles.root}>
      <button
        ref={button}
        type="button"
        className={styles.pill}
        data-state={state}
        data-confirm={confirming || undefined}
        aria-label={name && context ? `${name}: ${context}` : name}
        aria-describedby={describedBy ? `${hintId} ${describedBy}` : hintId}
        aria-disabled={isFull || undefined}
        onPointerDown={handlePointerDown}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onKeyDown={handleKeyDown}
        onKeyUp={handleKeyUp}
        onClick={handleClick}
        onBlur={release}
        onContextMenu={(event) => event.preventDefault()}
      >
        <span className={styles.text} aria-hidden={isFull || undefined}>
          <small>{rest.top}</small>
          <strong>{rest.big}</strong>
        </span>
        <span className={styles.fill}>
          <span className={styles.text} aria-hidden={!isFull || undefined}>
            <small>{shown.top}</small>
            <strong>{shown.big}</strong>
          </span>
          <span className={styles.dot} aria-hidden="true">
            {state === "holding" && <i className={styles.ring} />}
            {shown.icon}
          </span>
        </span>
      </button>

      <p id={hintId} className={styles.hint}>
        {hint}
      </p>

      <p className={styles.spoken} role="status">
        {spokenText(state, labels, confirming)}
      </p>
    </div>
  );
}
