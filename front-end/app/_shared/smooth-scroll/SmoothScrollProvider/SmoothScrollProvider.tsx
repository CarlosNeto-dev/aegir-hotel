"use client";

import Lenis from "lenis";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useMediaQuery } from "@/app/_shared/lib/device/useMediaQuery";
import { gsap, ScrollTrigger } from "@/app/_shared/lib/gsap";
import { isHeld, setLenis } from "@/app/_shared/lib/section-nav";
import { usePanels } from "@/app/_shared/panels/PanelProvider/usePanels";
import { useSettings } from "@/app/_shared/panels/settings-panel/SettingsProvider/useSettings";
import { startKeyboardScroll } from "@/app/_shared/smooth-scroll/keyboard-scroll";

/* Com menos movimento pedido, ou sem mouse (hover: none), fica a rolagem do navegador. */
const NO_SMOOTH_QUERY = "(prefers-reduced-motion: reduce), (hover: none)";

/*
 * A rolagem suave (Lenis), ligada pelo ajuste "Rolagem suave", e a rolagem
 * pelas setas do teclado, que vale com ou sem ela. A Lenis para enquanto um
 * painel está aberto ou um diálogo segura a página (isHeld).
 */
export default function SmoothScrollProvider({
  children,
}: {
  children: ReactNode;
}) {
  const { settings, ready } = useSettings();
  const { layer } = usePanels();
  const [lenis, setInstance] = useState<Lenis | null>(null);
  const enabled = ready && settings.smoothScroll;
  const { textSize, font, letters, photoShape, footer } = settings;
  /*
   * Acompanha a preferência ao vivo: quem liga "reduzir movimento" no
   * sistema com a página aberta perde a rolagem suave na hora, sem recarregar.
   */
  const noSmooth = useMediaQuery(NO_SMOOTH_QUERY);

  useEffect(() => {
    // Pergunta também agora: na hidratação o useMediaQuery ainda diz false.
    if (!enabled || noSmooth || window.matchMedia(NO_SMOOTH_QUERY).matches) return;

    const instance = new Lenis({ lerp: 0.1, allowNestedScroll: true });
    const tick = (time: number) => instance.raf(time * 1000);

    instance.on("scroll", ScrollTrigger.update);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);
    setLenis(instance);
    setInstance(instance);

    return () => {
      gsap.ticker.remove(tick);
      gsap.ticker.lagSmoothing(500, 33);
      instance.destroy();
      setLenis(null);
      setInstance(null);
    };
  }, [enabled, noSmooth]);

  useEffect(() => {
    if (!lenis) return;
    if (layer || isHeld()) lenis.stop();
    else lenis.start();
  }, [lenis, layer]);

  /*
   * As setas do teclado rolam de forma contínua, com ou sem a rolagem suave.
   * Os refs deixam o ouvinte ler sempre o valor atual sem ser recriado.
   */
  const lenisRef = useRef(lenis);
  const layerRef = useRef(layer);

  useEffect(() => {
    lenisRef.current = lenis;
    layerRef.current = layer;
  }, [lenis, layer]);

  useEffect(
    () =>
      startKeyboardScroll(
        () => lenisRef.current,
        () => Boolean(layerRef.current) || isHeld(),
      ),
    [],
  );

  /*
   * Os Ajustes de texto, fonte, letras, forma das fotos e rodapé mudam a
   * altura das seções sem mudar a janela, e o ScrollTrigger só mede de novo
   * quando a janela muda. Dois quadros depois (o SettingsProvider aplica o
   * estilo no efeito dele, que roda depois deste), Lenis e ScrollTrigger
   * medem a página de novo, senão as animações disparam no lugar velho.
   */
  useEffect(() => {
    if (!ready) return;

    let second = 0;
    const first = requestAnimationFrame(() => {
      second = requestAnimationFrame(() => {
        lenisRef.current?.resize();
        ScrollTrigger.refresh();
      });
    });

    return () => {
      cancelAnimationFrame(first);
      cancelAnimationFrame(second);
    };
  }, [ready, textSize, font, letters, photoShape, footer]);

  return children;
}
