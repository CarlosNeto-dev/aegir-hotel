"use client";

import { useEffect, useRef } from "react";

/*
 * O intervalo mínimo entre dois pedidos. Voltar à aba costuma disparar
 * `visibilitychange` e `focus` juntos, e a página que acabou de abrir já
 * buscou: os dois casos não merecem um pedido a mais.
 */
const MIN_GAP_MS = 2000;

/*
 * Pede os dados de novo quando a pessoa volta a esta página: a aba que
 * reaparece (`visibilitychange`) ou a janela que ganha o foco (duas janelas
 * lado a lado ficam as duas visíveis, e só o foco avisa). O servidor é quem
 * sabe a verdade: uma reserva cancelada no celular não pode continuar
 * "a pagar" no computador. `refresh` vai num ref, para a função nova de
 * cada render valer sem religar os ouvintes.
 */
export function useRefreshOnReturn(refresh: () => void, enabled: boolean): void {
  const latest = useRef(refresh);

  useEffect(() => {
    latest.current = refresh;
  });

  useEffect(() => {
    if (!enabled) return;

    let last = Date.now();

    const ask = (): void => {
      if (document.visibilityState !== "visible") return;
      const now = Date.now();
      if (now - last < MIN_GAP_MS) return;
      last = now;
      latest.current();
    };

    document.addEventListener("visibilitychange", ask);
    window.addEventListener("focus", ask);
    return () => {
      document.removeEventListener("visibilitychange", ask);
      window.removeEventListener("focus", ask);
    };
  }, [enabled]);
}
