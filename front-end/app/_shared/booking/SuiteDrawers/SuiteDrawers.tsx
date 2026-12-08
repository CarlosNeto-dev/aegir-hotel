"use client";

import { useEffect, useId, useRef, useState } from "react";
import type { SuiteView } from "@/app/_shared/lib/data/suite-details";
import { isBackKey } from "@/app/_shared/lib/keyboard";
import { suiteSections, type SectionId } from "@/app/_shared/booking/booking-utils/suite-sections";
import styles from "./SuiteDrawers.module.scss";

/* Cada gaveta é uma das partes de suite-sections. */
type DrawerId = SectionId;

/*
 * As três gavetas de vidro no alto, à direita. Cada uma é um só elemento: o
 * botão e o corpo moram na mesma caixa, que cresce para abrir e encolhe para
 * fechar (o padrão disclosure do WAI-ARIA APG: aria-expanded e
 * aria-controls). Uma aberta por vez, para a foto respirar. Esc ou um toque
 * fora (na foto) fecham. O corpo fechado é inert: não entra no Tab nem no
 * leitor de tela, embora continue no HTML para a animação.
 */
export default function SuiteDrawers({ suite }: { suite: SuiteView }) {
  const [open, setOpen] = useState<DrawerId | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const buttons = useRef<Partial<Record<DrawerId, HTMLButtonElement | null>>>({});
  const baseId = useId();

  useEffect(() => {
    if (!open) return;

    /* Esc, ou o Voltar do controle da TV, fecha a gaveta em vez de sair da página. */
    function handleKey(event: KeyboardEvent): void {
      if (!isBackKey(event) || !open) return;
      event.preventDefault();
      setOpen(null);
      buttons.current[open]?.focus();
    }

    function handlePointer(event: PointerEvent): void {
      if (!root.current?.contains(event.target as Node)) setOpen(null);
    }

    document.addEventListener("keydown", handleKey);
    document.addEventListener("pointerdown", handlePointer);
    return () => {
      document.removeEventListener("keydown", handleKey);
      document.removeEventListener("pointerdown", handlePointer);
    };
  }, [open]);

  return (
    <div ref={root} className={styles.root}>
      {suiteSections(suite).map(({ id, title, hint, content }) => {
        const isOpen = open === id;
        const bodyId = `${baseId}-${id}`;

        return (
          <div key={id} className={styles.drawer} data-theme-piece="" data-open={isOpen || undefined} data-wide={id === "rules" || undefined}>
            <button
              ref={(node) => {
                buttons.current[id] = node;
              }}
              type="button"
              className={styles.toggle}
              aria-expanded={isOpen}
              aria-controls={bodyId}
              onClick={() => setOpen(isOpen ? null : id)}
            >
              <span className={styles.title}>{title}</span>
              {hint && <span className={styles.hint}>{hint}</span>}
              <i className={styles.chevron} aria-hidden="true" />
            </button>

            <div id={bodyId} className={styles.body} inert={!isOpen}>
              <div className={styles.inner}>{content}</div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
