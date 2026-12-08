"use client";

import { useEffect, type RefObject } from "react";

/*
 * A pílula clara que desliza até o link ativo. Ela lê a posição e a largura
 * do link que casa com `selector` e as escreve na raiz (--ind-x, --ind-w,
 * --ind-o); o CSS faz o resto. `key` é o que muda o link ativo (a seção ou a
 * rota): quando ele muda, a pílula anda.
 */
export function usePillIndicator(
  rootRef: RefObject<HTMLElement | null>,
  selector: string,
  key: unknown,
): void {
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    const placeIndicator = () => {
      const link = root.querySelector<HTMLElement>(selector);
      root.style.setProperty("--ind-x", `${link?.offsetLeft ?? 0}px`);
      root.style.setProperty("--ind-w", `${link?.offsetWidth ?? 0}px`);
      root.style.setProperty("--ind-o", link ? "1" : "0");

      /*
       * A transição só liga depois da primeira posição real (link com
       * largura). Sem isso a pílula vinha deslizando do x=0 a cada página.
       * Ler offsetWidth força o navegador a aplicar a posição sem transição
       * antes de o sinal ligá-la; o CSS (data-pill-ready) faz o resto.
       */
      if (link && link.offsetWidth > 0 && root.dataset.pillReady !== "true") {
        void root.offsetWidth;
        root.dataset.pillReady = "true";
      }
    };

    /*
     * ResizeObserver avisa sempre que a lista muda de tamanho: janela, fonte
     * que terminou de carregar, tamanho do texto nos Ajustes. Só "resize"
     * da janela deixaria a pílula fora do lugar nesses casos.
     */
    placeIndicator();
    const observer = new ResizeObserver(placeIndicator);
    observer.observe(root);
    return () => observer.disconnect();
  }, [rootRef, selector, key]);
}
