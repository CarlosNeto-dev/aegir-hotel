"use client";

import { useEffect, useState } from "react";

/* Quanto tempo parado até a dica das teclas voltar: o bastante para não piscar entre dois toques. */
export const HINT_IDLE_MS = 6000;

/*
 * A dica das teclas do controle (a barra no pé da TV): aparece ao chegar,
 * some com o primeiro uso (quem já apertou já sabe) e volta depois de um
 * tempo sem nenhuma tecla, para quem largou o controle e voltou.
 */
export function useIdleHint(idleMs: number = HINT_IDLE_MS): boolean {
  const [shown, setShown] = useState(true);

  useEffect(() => {
    let timer = 0;

    function onInput(): void {
      setShown(false);
      window.clearTimeout(timer);
      timer = window.setTimeout(() => setShown(true), idleMs);
    }

    window.addEventListener("keydown", onInput, { capture: true });
    window.addEventListener("pointerdown", onInput, { capture: true });
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("keydown", onInput, { capture: true });
      window.removeEventListener("pointerdown", onInput, { capture: true });
    };
  }, [idleMs]);

  return shown;
}
