"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";
import styles from "./DetailPanel.module.scss";

type DetailPanelProps = {
  title: string;
  /* Um resumo ao lado do título recolhido, como "8 itens". */
  note?: string;
  open: boolean;
  /* O painel do percurso usa a largura maior, com duas colunas. */
  wide?: boolean;
  onOpen: () => void;
  onClose: () => void;
  children: ReactNode;
};

/*
 * Um painel de vidro no canto da seção, aberto ou recolhido num botão "+".
 * Quem abre ou fecha com um clique leva o foco junto: abrir vai para o ×,
 * fechar volta para o "+". Quando a página abre o painel sozinha (primeira
 * visita), o foco fica onde estava.
 */
export default function DetailPanel({ title, note, open, wide, onOpen, onClose, children }: DetailPanelProps) {
  const toggleButton = useRef<HTMLButtonElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const moveFocus = useRef(false);
  const titleId = useId();

  useEffect(() => {
    if (!moveFocus.current) return;
    moveFocus.current = false;
    (open ? closeButton : toggleButton).current?.focus({ preventScroll: true });
  }, [open]);

  function handleOpen(): void {
    moveFocus.current = true;
    onOpen();
  }

  function handleClose(): void {
    moveFocus.current = true;
    onClose();
  }

  if (!open) {
    return (
      <button ref={toggleButton} type="button" className={styles.peek} aria-expanded="false" onClick={handleOpen}>
        <span>{title}</span>
        {note && <span className={styles.note}>{note}</span>}
        <span className={styles.plus} aria-hidden="true">
          +
        </span>
      </button>
    );
  }

  return (
    <section className={styles.root} data-wide={wide || undefined} aria-labelledby={titleId} data-lenis-prevent>
      <div className={styles.top}>
        <h3 id={titleId} className={styles.title}>
          {title}
        </h3>
        <button
          ref={closeButton}
          type="button"
          className={styles.close}
          aria-label={`Fechar ${title.toLowerCase()}`}
          onClick={handleClose}
        >
          <span aria-hidden="true">×</span>
        </button>
      </div>
      {children}
    </section>
  );
}
