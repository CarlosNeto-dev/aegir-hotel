"use client";

import { useEffect, useState, type RefObject } from "react";
import { JUMP_EVENT } from "../../lib/section-nav";
import { onScrollFrame } from "../../lib/scroll-frame";

const MIN_STEP = 6;
const START_HIDING = 0.5;
const REVEAL_EDGE = 96;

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

export function useHeaderHidden(ref: RefObject<HTMLElement | null>, locked: boolean) {
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    if (locked) {
      setHidden(false);
      return;
    }

    let last = window.scrollY;

    const stopScroll = onScrollFrame(() => {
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
      window.removeEventListener(JUMP_EVENT, reveal);
      window.removeEventListener("pointermove", onPointer);
    };
  }, [locked, ref]);

  return hidden;
}
