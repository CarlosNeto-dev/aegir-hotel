import { useEffect, useRef } from "react";
import { ScrollTrigger } from "@/app/_shared/lib/gsap";
import { anchorTop, jumpTo, lockHash } from "@/app/_shared/lib/section-nav";

const SETTLE_MS = 400;

/*
 * Abre a página na âncora do endereço (/#reserva, por exemplo). `ready` diz
 * quando o layout parou de mudar: o pin da Suítes só nasce depois que o
 * catálogo chega, e pular antes deixaria a página milhares de pixels acima
 * da âncora. Até lá, o endereço fica travado (lockHash), para a seção que
 * passa na tela não trocar o #.
 */
export function useHashScroll(ready: boolean) {
  const pending = useRef<string | null>(null);

  useEffect(() => {
    document.fonts?.ready.then(() => ScrollTrigger.refresh());
  }, []);

  useEffect(() => {
    const id = window.location.hash.slice(1);
    if (!id) return;

    pending.current = id;
    lockHash(true);
    return () => lockHash(false);
  }, []);

  useEffect(() => {
    const id = pending.current;
    if (!ready || !id) return;

    let timer = 0;
    let frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(() => {
        pending.current = null;
        ScrollTrigger.refresh();
        const y = anchorTop(id);
        if (y !== null) jumpTo(y);
        timer = window.setTimeout(() => lockHash(false), SETTLE_MS);
      });
    });

    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(timer);
    };
  }, [ready]);
}
