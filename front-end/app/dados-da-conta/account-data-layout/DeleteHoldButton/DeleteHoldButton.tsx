"use client";

import { useEffect, useId, useRef, type KeyboardEvent, type PointerEvent } from "react";
import {
  HOLD_MS,
  RELEASE_MS,
  type DeleteHoldEvent,
  type DeleteHoldState,
} from "../delete-hold";
import styles from "./DeleteHoldButton.module.scss";

type DeleteHoldButtonProps = {
  state: DeleteHoldState;
  dispatch: (event: DeleteHoldEvent) => void;
  tv: boolean;
  /* Antes de segurar: false não começa (a senha vazia, por exemplo). */
  canStart: () => boolean;
  onFilled: () => void;
};

type PillText = { top: string; big: string; icon: string };

const SECONDS = HOLD_MS / 1000;

/* O texto da camada cheia em cada fim: enviando, excluída ou recusada. */
const FULL: Record<"sending" | "done" | "failed", PillText> = {
  sending: { top: "Sem volta", big: "Excluindo…", icon: "•" },
  done: { top: "Até logo", big: "Conta excluída", icon: "✓" },
  failed: { top: "Não excluída", big: "Veja o aviso", icon: "!" },
};

/* O que o leitor de tela ouve em cada estado; a recusa já tem o alerta do formulário. */
const SPOKEN: Record<DeleteHoldState, string> = {
  idle: "",
  holding: "Segurando… Solte para desistir.",
  sending: "Excluindo a conta…",
  done: "Conta excluída.",
  failed: "",
};

/* Abaixo disso, soltar foi um toque, não uma tentativa de segurar. */
const TAP = 0.08;

function isHoldKey(key: string): boolean {
  return key === "Enter" || key === " ";
}

/*
 * A pílula "segure para excluir" do cartão 04: uma cópia do HoldButton de
 * reservar (acomodacoes/[codigo]/booking-layout/HoldButton), na cor de erro
 * e sem o "caminho" depois do sucesso (a página sai para o início). O de
 * reservar não muda: uma ação destrutiva não fica presa ao fluxo de reservar.
 *
 * Segurar (dedo, mouse, Enter, Espaço ou o OK da TV) faz a camada vermelha
 * nascer do círculo e cobrir a pílula em HOLD_MS; cheia, ela avisa
 * (onFilled) e o cartão envia. Soltar antes esvazia em RELEASE_MS, e um
 * toque rápido balança o círculo. O progresso mora numa variável CSS (--p)
 * escrita a cada quadro; o fim é um setTimeout, exato mesmo com a aba em
 * segundo plano. O gesto é explicado (aria-describedby) e cada passo é
 * anunciado numa região de status que já existe na página.
 */
export default function DeleteHoldButton({ state, dispatch, tv, canStart, onFilled }: DeleteHoldButtonProps) {
  const hintId = useId();
  const button = useRef<HTMLButtonElement>(null);
  const holding = useRef(false);
  const progress = useRef(0);
  const startedAt = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const frame = useRef(0);

  const isFull = state === "sending" || state === "done" || state === "failed";
  const rest: PillText = { top: "Sem volta", big: tv ? "Segure OK para excluir" : "Segure para excluir", icon: "›" };
  const shown = isFull ? FULL[state] : rest;
  const hint = tv
    ? `Segure OK por ${SECONDS} segundos. Soltar antes não exclui.`
    : `Segure o botão, ou Enter ou Espaço, por ${SECONDS} segundos. Soltar antes não exclui.`;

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
    paint(Math.min((performance.now() - startedAt.current) / HOLD_MS, 1));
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

    holding.current = true;
    cancelAnimationFrame(frame.current);
    startedAt.current = performance.now() - progress.current * HOLD_MS;
    timer.current = setTimeout(fill, HOLD_MS * (1 - progress.current));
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
    const from = Math.min((performance.now() - startedAt.current) / HOLD_MS, 1);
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
    try {
      event.currentTarget.setPointerCapture?.(event.pointerId);
    } catch {}
    press();
  }

  /* A repetição da tecla presa não recomeça a segurar. */
  function handleKeyDown(event: KeyboardEvent): void {
    if (!isHoldKey(event.key)) return;
    event.preventDefault();
    if (!event.repeat) press();
  }

  function handleKeyUp(event: KeyboardEvent): void {
    if (isHoldKey(event.key)) release();
  }

  return (
    <div className={styles.root}>
      <button
        ref={button}
        type="button"
        className={styles.pill}
        data-state={state}
        aria-describedby={hintId}
        aria-disabled={isFull || undefined}
        onPointerDown={handlePointerDown}
        onPointerUp={release}
        onPointerCancel={release}
        onKeyDown={handleKeyDown}
        onKeyUp={handleKeyUp}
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
        {SPOKEN[state]}
      </p>
    </div>
  );
}
