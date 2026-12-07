"use client";

import { useEffect, useState, type RefObject } from "react";
import { JUMP_EVENT } from "../../lib/section-nav";
import { onScrollFrame } from "../../lib/scroll-frame";

/*
 * Rolagens menores que isso (px) se somam até passar dele: só então o header
 * decide se some ou volta.
 */
const MIN_STEP = 6;

/* O header só some depois de rolada esta fração da altura da tela. */
const START_HIDING = 0.5;

/* Com o mouse a menos disso (px) do topo da tela, o header volta. */
const REVEAL_EDGE = 96;

/* Quanto tempo sem rolar até o vidro do header voltar a desfocar. */
const STILL_MS = 200;

/*
 * O header tem um foco visível de teclado dentro dele? Num navegador sem o
 * seletor :focus-visible (TVs e celulares antigos), o querySelector lança
 * erro e travaria a rolagem; aí vale qualquer foco dentro do header.
 */
function hasVisibleFocus(header: HTMLElement | null): boolean {
  if (!header) return false;

  try {
    return header.querySelector(":focus-visible") !== null;
  } catch {
    return header.contains(document.activeElement);
  }
}

/*
 * O header some ao rolar para baixo e volta ao rolar para cima, ao saltar
 * para uma seção ou com o mouse perto do topo. Com um foco de teclado visível
 * dentro dele, não some. Com `locked`, fica sempre à vista.
 */
export function useHeaderHidden(ref: RefObject<HTMLElement | null>, locked: boolean): boolean {
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    if (locked) {
      setHidden(false);
      return;
    }

    let last = window.scrollY;
    let stillTimer = 0;

    /*
     * Enquanto a página rola, o header marca data-moving: o vidro dele troca o
     * desfoque por um fundo quase opaco. O desfoque é refeito a cada quadro
     * sobre o que se move embaixo (o mapa da Ilha, as fotos) e derrubava o fps
     * ao rolar para cima, que é quando o header aparece.
     */
    const markMoving = () => {
      const root = ref.current;
      if (!root) return;
      if (!root.hasAttribute("data-moving")) root.setAttribute("data-moving", "");
      window.clearTimeout(stillTimer);
      stillTimer = window.setTimeout(() => root.removeAttribute("data-moving"), STILL_MS);
    };

    const stopScroll = onScrollFrame(() => {
      if (window.scrollY !== last) markMoving();
      const y = window.scrollY;
      const step = y - last;
      if (Math.abs(step) < MIN_STEP) return;
      last = y;

      const focused = hasVisibleFocus(ref.current);
      setHidden(step > 0 && y > window.innerHeight * START_HIDING && !focused);
    });

    const reveal = () => {
      last = window.scrollY;
      setHidden(false);
    };

    const onPointer = (event: PointerEvent) => {
      if (event.pointerType === "mouse" && event.clientY < REVEAL_EDGE) reveal();
    };

    window.addEventListener(JUMP_EVENT, reveal);
    window.addEventListener("pointermove", onPointer, { passive: true });

    return () => {
      stopScroll();
      window.clearTimeout(stillTimer);
      ref.current?.removeAttribute("data-moving");
      window.removeEventListener(JUMP_EVENT, reveal);
      window.removeEventListener("pointermove", onPointer);
    };
  }, [locked, ref]);

  return hidden;
}
