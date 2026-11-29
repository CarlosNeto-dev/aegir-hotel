"use client";

import { useCallback, useSyncExternalStore } from "react";

/* No servidor não há tela para perguntar: a resposta é sempre "não". */
function getServerMatch(): boolean {
  return false;
}

/*
 * A media query bate agora? Lê com useSyncExternalStore, sem estado
 * duplicado: false no servidor e na hidratação, depois a resposta da tela,
 * e acompanha o "change" (por exemplo, um mouse ligado num tablet).
 *
 * Não guarda o MediaQueryList entre chamadas: cada leitura pergunta de novo
 * ao matchMedia, que é barato, e os testes podem trocar o matchMedia falso.
 */
export function useMediaQuery(query: string): boolean {
  const subscribe = useCallback(
    (listener: () => void) => {
      const list = window.matchMedia(query);
      list.addEventListener("change", listener);

      return () => list.removeEventListener("change", listener);
    },
    [query],
  );

  const getSnapshot = useCallback(
    () => window.matchMedia(query).matches,
    [query],
  );

  return useSyncExternalStore(subscribe, getSnapshot, getServerMatch);
}
