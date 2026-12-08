"use client";

import { useEffect, useRef, useState } from "react";
import { readLinkToken, storedLinkToken, storeLinkToken } from "./link-token";

/*
 * O token do link de uma página aberta por e-mail (#token=…). undefined
 * enquanto o link ainda não foi lido (o servidor não vê o fragmento, então o
 * primeiro desenho é o mesmo dos dois lados); null quando não há token.
 *
 * O fragmento sai da barra de endereço na primeira leitura, para o token não
 * ficar no histórico, numa captura de tela nem num link copiado. Antes disso
 * ele vai para o sessionStorage (storageKey), e um reload sem o fragmento
 * reaproveita o guardado; um link novo na mesma aba substitui o guardado.
 * No Strict Mode (dev) o React roda o efeito duas vezes, e a primeira já
 * apagou o fragmento: a segunda reaproveita o que já foi lido.
 */
export function useLinkToken(storageKey: string): string | null | undefined {
  const [token, setToken] = useState<string | null | undefined>(undefined);
  /* undefined = o link ainda não foi lido; null = foi lido e não tinha token. */
  const readRef = useRef<string | null | undefined>(undefined);

  useEffect(() => {
    if (readRef.current === undefined) {
      const fromLink = readLinkToken(window.location.hash);
      if (fromLink) storeLinkToken(storageKey, fromLink);
      readRef.current = fromLink ?? storedLinkToken(storageKey);
      if (window.location.hash) {
        window.history.replaceState(
          window.history.state,
          "",
          `${window.location.pathname}${window.location.search}`,
        );
      }
    }
    setToken(readRef.current);
  }, [storageKey]);

  return token;
}
