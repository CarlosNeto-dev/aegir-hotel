"use client";

import { useEffect, useRef, type KeyboardEvent, type PointerEvent } from "react";
import { HOLD_MS, RELEASE_MS, type HoldEvent, type HoldState } from "../../booking-utils/hold-machine";
import styles from "./HoldButton.module.scss";

/* As duas linhas da pílula: a pequena em cima (top) e a grande (big). */
export type HoldText = { top: string; big: string };

type HoldButtonProps = {
  state: HoldState;
  dispatch: (event: HoldEvent) => void;
  /* O texto do repouso, que a camada escura repete enquanto cresce. */
  rest: HoldText;
  /* O texto da camada cheia: enviando, aceita ou recusada. */
  full: HoldText;
  icon: string;
  /* Antes de segurar: false não começa (sem login, por exemplo). */
  canStart: () => boolean;
  onFilled: () => void;
  /* Aceita (done), a pílula vira o caminho: um toque novo chama isto. */
  onDone?: () => void;
};

/* Abaixo disso, soltar foi um toque, não uma tentativa de segurar. */
const TAP = 0.08;

/* As teclas que seguram, como o dedo no círculo. */
function isHoldKey(key: string): boolean {
  return key === "Enter" || key === " ";
}

/*
 * A pílula "segure para reservar". Segurar (dedo, mouse, Enter ou Espaço)
 * faz a camada escura nascer do círculo e cobrir a pílula em HOLD_MS; cheia,
 * ela avisa (onFilled) e a página envia. Soltar antes esvazia em RELEASE_MS,
 * e um toque rápido balança o círculo, a dica de que é para segurar.
 *
 * O progresso mora numa variável CSS (--p) escrita a cada quadro, sem
 * re-render. Quem decide o fim é um setTimeout, e não o quadro: o tempo
 * fica exato mesmo com a aba em segundo plano. A lógica lê refs, porque o
 * estado do React chega um render atrasado dentro dos handlers.
 */
export default function HoldButton({ state, dispatch, rest, full, icon, canStart, onFilled, onDone }: HoldButtonProps) {
  const button = useRef<HTMLButtonElement>(null);
  const holding = useRef(false);
  const doneTouch = useRef(false);
  const progress = useRef(0);
  const startedAt = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const frame = useRef(0);

  const isFull = state === "sending" || state === "done" || state === "failed";

  /* De volta ao repouso (reset) com a pílula cheia: ela esvazia de uma vez. */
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

  /* Guarda o progresso no ref e o escreve em --p, sem re-render. */
  function paint(value: number): void {
    progress.current = value;
    button.current?.style.setProperty("--p", String(value));
  }

  /* Um quadro do enchimento, pelo tempo desde o começo; segue enquanto a pessoa segura. */
  function grow(): void {
    paint(Math.min((performance.now() - startedAt.current) / HOLD_MS, 1));
    if (holding.current) frame.current = requestAnimationFrame(grow);
  }

  /* O fim do HOLD_MS (o setTimeout): a pílula fica cheia e avisa a página. */
  function fill(): void {
    holding.current = false;
    cancelAnimationFrame(frame.current);
    paint(1);
    dispatch("filled");
    onFilled();
  }

  /*
   * Começa a segurar a partir do ponto onde a pílula está (ela pode ainda
   * estar esvaziando), e o tempo que falta encolhe na mesma medida.
   */
  function press(): void {
    if (state !== "idle" || holding.current || !canStart()) return;

    holding.current = true;
    cancelAnimationFrame(frame.current);
    startedAt.current = performance.now() - progress.current * HOLD_MS;
    timer.current = setTimeout(fill, HOLD_MS * (1 - progress.current));
    dispatch("press");
    frame.current = requestAnimationFrame(grow);
  }

  /* Esvazia do ponto onde parou, no mesmo ritmo de RELEASE_MS para a pílula toda. */
  function shrink(from: number, at: number): void {
    const value = Math.max(from - (performance.now() - at) / RELEASE_MS, 0);
    paint(value);
    if (value > 0) frame.current = requestAnimationFrame(() => shrink(from, at));
  }

  /* Soltou antes de encher: a pílula esvazia, e um toque rápido ainda balança o círculo. */
  function release(): void {
    if (!holding.current) return;

    holding.current = false;
    clearTimeout(timer.current);
    cancelAnimationFrame(frame.current);
    const from = Math.min((performance.now() - startedAt.current) / HOLD_MS, 1);
    if (from < TAP) nudge();
    dispatch("release");
    shrink(from, performance.now());
  }

  /* Tira e põe a marca para a animação recomeçar a cada toque. */
  function nudge(): void {
    const node = button.current;
    if (!node) return;
    node.removeAttribute("data-nudge");
    void node.offsetWidth;
    node.setAttribute("data-nudge", "");
  }

  function handlePointerDown(event: PointerEvent<HTMLButtonElement>): void {
    if (event.button !== 0) return;
    doneTouch.current = state === "done";
    // A captura mantém o soltar aqui mesmo se o dedo escorregar; sem ela, segue.
    try {
      event.currentTarget.setPointerCapture?.(event.pointerId);
    } catch {}
    press();
  }

  /*
   * A repetição da tecla presa (event.repeat) não recomeça a segurar. Em done,
   * só uma tecla nova vale: o navegador transforma ela no clique (Enter já no
   * keydown, Espaço no keyup); a repetição da tecla que reservou é barrada.
   */
  function handleKeyDown(event: KeyboardEvent): void {
    if (!isHoldKey(event.key)) return;

    if (state === "done" && !event.repeat) {
      doneTouch.current = true;
      return;
    }

    event.preventDefault();
    if (!event.repeat) press();
  }

  function handleKeyUp(event: KeyboardEvent): void {
    if (isHoldKey(event.key)) release();
  }

  /*
   * O clique só abre o caminho se o toque começou já em done: quem ainda
   * segura quando o 201 chega solta o dedo, e esse clique não é um pedido.
   */
  function handleClick(): void {
    if (state === "done" && doneTouch.current) onDone?.();
    doneTouch.current = false;
  }

  return (
    <button
      ref={button}
      type="button"
      className={styles.root}
      data-state={state}
      onPointerDown={handlePointerDown}
      onPointerUp={release}
      onPointerCancel={release}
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
          <small>{isFull ? full.top : rest.top}</small>
          <strong>{isFull ? full.big : rest.big}</strong>
        </span>
        <span className={styles.dot} aria-hidden="true">
          {state === "holding" && <i className={styles.ring} />}
          {icon}
        </span>
      </span>
    </button>
  );
}
