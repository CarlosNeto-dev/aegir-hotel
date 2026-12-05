"use client";

import { useEffect, useRef } from "react";
import { gsap } from "../../lib/gsap";
import { setCurtain } from "../../lib/section-nav";
import styles from "./SectionCurtain.module.scss";

/*
 * A cortina dos saltos longos: sobe cobrindo a tela, mostra "Indo para" e o
 * nome da seção, chama jump() com a tela coberta e desce. Uma aba em segundo
 * plano quase não entrega quadros: a navegação se solta pelo relógio
 * (section-nav.ts) e a cortina antiga pode ainda estar viva quando a próxima
 * começa. A nova sempre encerra a anterior. Numa troca de página (goToPage),
 * ela fica parada, fechada, até a página nova estar pronta (hold).
 */
export default function SectionCurtain() {
  const rootRef = useRef<HTMLDivElement>(null);
  const labelRef = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    let running: gsap.core.Timeline | null = null;

    const stop = setCurtain((label, jump, done, hold) => {
      const root = rootRef.current;
      const text = labelRef.current;
      if (!root || !text) {
        jump();
        done();
        return;
      }

      running?.kill();
      text.textContent = label;
      const parts = root.children;

      const timeline = gsap.timeline({
        onComplete: () => {
          if (running === timeline) running = null;
          gsap.set(root, { clearProps: "clipPath,visibility" });
          done();
        },
      });
      running = timeline;

      // Troca de página: a cortina para fechada até a página nova ficar pronta.
      let released = !hold;
      void hold?.then(() => {
        released = true;
        if (running === timeline && timeline.paused()) timeline.play();
      });

      timeline
        .set(root, { visibility: "visible" })
        .fromTo(
          root,
          { clipPath: "inset(100% 0% 0% 0%)" },
          { clipPath: "inset(0% 0% 0% 0%)", duration: 0.55, ease: "power3.inOut" },
        )
        .fromTo(
          parts,
          { y: 18, autoAlpha: 0 },
          { y: 0, autoAlpha: 1, duration: 0.4, stagger: 0.06, ease: "power2.out" },
          0.25,
        )
        .add(jump, 0.62)
        .call(() => {
          if (!released) timeline.pause();
        }, [], 1)
        .to(
          parts,
          { y: -14, autoAlpha: 0, duration: 0.3, stagger: 0.04, ease: "power2.in" },
          1.05,
        )
        .to(
          root,
          { clipPath: "inset(0% 0% 100% 0%)", duration: 0.6, ease: "power3.inOut" },
          1.2,
        );
    });

    return () => {
      running?.kill();
      stop();
    };
  }, []);

  return (
    <div ref={rootRef} className={styles.root} aria-hidden="true">
      <span className={styles.kicker}>Indo para</span>
      <p ref={labelRef} className={styles.label} />
    </div>
  );
}
