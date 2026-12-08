"use client";

import { useEffect, useRef, useState } from "react";

/*
 * O caminho de quem não consegue segurar. Leitor de tela (o modo de leitura
 * do NVDA, o toque duplo do VoiceOver e do TalkBack), controle por voz e
 * acionadores mandam só um clique, sem apertar antes: para eles, o primeiro
 * clique pede confirmação e o segundo, em até CONFIRM_MS, faz a ação. Quem
 * segura não muda nada: o clique que fecha um aperto nosso é ignorado.
 */
export const CONFIRM_MS = 5000;

/*
 * Depois de apertar ou soltar (dedo, mouse, Enter, Espaço), o clique que o
 * navegador manda em seguida é o fim desse gesto, e não um pedido novo.
 */
const TRAILING_MS = 600;

export type ConfirmClick = {
  /* A pílula espera o segundo clique. */
  confirming: boolean;
  /* Chame a cada aperto ou soltar nosso: o clique que vier logo depois não conta. */
  markGesture: () => void;
  /*
   * Um clique na pílula em repouso. true: é o segundo, faça a ação agora.
   * false: ou é o fim de um gesto nosso, ou é o primeiro (que só pede
   * confirmação), ou não pode começar.
   */
  click: (canStart: () => boolean) => boolean;
  /* Volta ao repouso sem fazer nada (por exemplo, a pessoa passou a segurar). */
  disarm: () => void;
  /* O clique veio de um gesto nosso (para quem trata outros cliques, como o "done"). */
  isTrailing: () => boolean;
};

export function useConfirmClick(): ConfirmClick {
  const [confirming, setConfirming] = useState(false);
  const armed = useRef(false);
  const gestureAt = useRef(Number.NEGATIVE_INFINITY);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => () => clearTimeout(timer.current), []);

  function markGesture(): void {
    gestureAt.current = performance.now();
  }

  function isTrailing(): boolean {
    return performance.now() - gestureAt.current < TRAILING_MS;
  }

  function disarm(): void {
    clearTimeout(timer.current);
    if (!armed.current) return;
    armed.current = false;
    setConfirming(false);
  }

  function click(canStart: () => boolean): boolean {
    if (isTrailing()) return false;

    if (armed.current) {
      disarm();
      return canStart();
    }

    if (!canStart()) return false;
    armed.current = true;
    setConfirming(true);
    timer.current = setTimeout(disarm, CONFIRM_MS);
    return false;
  }

  return { confirming, markGesture, click, disarm, isTrailing };
}
