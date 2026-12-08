import { useEffect, useRef } from "react";
import { ScrollTrigger } from "@/app/_shared/lib/gsap";
import { anchorTop, jumpTo, lockHash } from "@/app/_shared/lib/section-nav";

/* Quanto o endereço continua travado depois do pulo, enquanto a página assenta. */
const SETTLE_MS = 400;

/*
 * Abre a página na âncora do endereço (/#galeria, por exemplo). `ready` diz
 * quando o layout parou de mudar: o pin da Suítes só nasce depois que o
 * catálogo chega, e pular antes deixaria a página milhares de pixels acima
 * da âncora. Até lá, o endereço fica travado (lockHash), para a seção que
 * passa na tela não trocar o #.
 */
export function useHashScroll(ready: boolean): void {
  /* A âncora que ainda falta abrir (null depois do pulo ou sem # no endereço). */
  const pending = useRef<string | null>(null);

  /* Uma fonte que chega depois pode mudar a altura do texto: as medidas do ScrollTrigger são refeitas. */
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

  /*
   * Com o layout pronto, espera dois quadros, refaz as medidas e pula para a
   * âncora. O endereço só destrava SETTLE_MS depois do pulo.
   */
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
