"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";
import type { Layer } from "@/app/_shared/panels/PanelProvider/PanelProvider";
import { usePanels } from "@/app/_shared/panels/PanelProvider/usePanels";
import { IconClose } from "@/app/_shared/site-header/header-utils/HeaderIcons/HeaderIcons";
import { useModalFocus } from "@/app/_shared/lib/dialog/useModalFocus";
import { isTyping } from "@/app/_shared/lib/keyboard";
import { useTvMode } from "@/app/_shared/lib/device/useTvMode";
import styles from "./SidePanel.module.scss";

/*
 * Na TV, quantos ▶ fecham o painel e o tempo máximo entre um e outro para
 * contarem como seguidos.
 */
const ARROW_LIMIT = 3;
const ARROW_WINDOW_MS = 900;

type SidePanelProps = {
  layer: Layer;
  id: string;
  eyebrow: string;
  title: string;
  foot?: ReactNode;
  children: ReactNode;
};

/*
 * O painel que entra pela direita, o mesmo para o menu, os Ajustes e a
 * conta. Ele abre quando o PanelProvider aponta para a sua camada (layer).
 * Aberto, é um diálogo modal: o foco fica preso nele e começa no "Fechar"
 * (useModalFocus).
 */
export default function SidePanel({
  layer,
  id,
  eyebrow,
  title,
  foot,
  children,
}: SidePanelProps) {
  const titleId = useId();
  const { layer: openLayer, close } = usePanels();
  const rootRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const arrows = useRef({ count: 0, last: 0 });
  const onTv = useTvMode();
  const isOpen = openLayer === layer;

  useModalFocus({ open: isOpen, root: rootRef, panel: panelRef, initial: closeRef, onClose: close });

  /* Na TV, três ▶ seguidos fecham o painel (ele entra pela direita). */
  useEffect(() => {
    if (!isOpen || !onTv) return;
    arrows.current = { count: 0, last: 0 };

    const countArrows = (event: KeyboardEvent) => {
      if (event.key !== "ArrowRight" || isTyping(event.target)) {
        arrows.current.count = 0;
        return;
      }
      const recent = event.timeStamp - arrows.current.last < ARROW_WINDOW_MS;
      arrows.current.count = recent ? arrows.current.count + 1 : 1;
      arrows.current.last = event.timeStamp;
      if (arrows.current.count >= ARROW_LIMIT) close();
    };

    document.addEventListener("keydown", countArrows);
    return () => document.removeEventListener("keydown", countArrows);
  }, [isOpen, close, onTv]);

  return (
    <div ref={rootRef} className={styles.root} data-open={isOpen ? "" : undefined}>
      <div className={styles.backdrop} aria-hidden="true" onClick={close} />

      <div
        ref={panelRef}
        id={id}
        className={styles.panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
      >
        <div className={styles.head}>
          <div className={styles.heading}>
            <span className={styles.eyebrow}>{eyebrow}</span>
            <h2 id={titleId} className={styles.title}>
              {title}
            </h2>
          </div>

          <button
            ref={closeRef}
            type="button"
            className={styles.close}
            onClick={close}
          >
            <IconClose />
            <span>Fechar</span>
          </button>
        </div>

        <div className={styles.body}>{children}</div>

        {foot && <div className={styles.foot}>{foot}</div>}
      </div>
    </div>
  );
}
