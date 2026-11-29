"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";
import { usePanels, type Layer } from "../PanelProvider/PanelProvider";
import { IconClose } from "../../site-header/header-utils/HeaderIcons/HeaderIcons";
import { isBackKey, isTyping } from "@/app/_shared/lib/keyboard";
import { useTvMode } from "@/app/_shared/lib/device/useTvMode";
import styles from "./SidePanel.module.scss";

const ARROW_LIMIT = 3;
const ARROW_WINDOW_MS = 900;
const FOCUSABLE =
  'button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/*
 * Deixa inerte (sem foco, clique nem leitura) tudo o que está fora do
 * painel aberto: sobe do painel até o <body> e marca os irmãos de cada
 * nível. Assim o leitor de tela também fica preso no dialog, e não só o Tab.
 * Devolve a função que desfaz, tirando a marca só de quem ela pôs.
 */
function makeOutsideInert(element: HTMLElement): () => void {
  const changed: HTMLElement[] = [];
  let node: HTMLElement = element;

  while (node !== document.body && node.parentElement) {
    const parent: HTMLElement = node.parentElement;

    for (const sibling of Array.from(parent.children)) {
      if (sibling === node || !(sibling instanceof HTMLElement)) continue;
      if (sibling.inert) continue;
      sibling.inert = true;
      changed.push(sibling);
    }

    node = parent;
  }

  return () => {
    changed.forEach((sibling) => {
      sibling.inert = false;
    });
  };
}

type SidePanelProps = {
  layer: Layer;
  id: string;
  eyebrow: string;
  title: string;
  foot?: ReactNode;
  children: ReactNode;
};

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
  const isOpen = openLayer === layer;
  const rootRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const arrows = useRef({ count: 0, last: 0 });
  const onTv = useTvMode();

  useEffect(() => {
    if (!isOpen || !rootRef.current) return;
    const previous = document.activeElement as HTMLElement | null;
    const restoreOutside = makeOutsideInert(rootRef.current);
    closeRef.current?.focus();

    return () => {
      restoreOutside();
      requestAnimationFrame(() => previous?.focus());
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    arrows.current = { count: 0, last: 0 };

    const trapFocus = (event: KeyboardEvent) => {
      const items = panelRef.current?.querySelectorAll<HTMLElement>(FOCUSABLE);
      if (!items?.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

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

    const handleKeyDown = (event: KeyboardEvent) => {
      if (isBackKey(event)) {
        event.preventDefault();
        close();
        return;
      }
      if (event.key === "Tab") trapFocus(event);
      if (onTv) countArrows(event);
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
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
