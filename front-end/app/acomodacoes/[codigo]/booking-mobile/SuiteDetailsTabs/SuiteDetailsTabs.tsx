"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import type { SuiteView } from "@/app/_shared/lib/data/suite-details";
import { suiteSections, type SectionId } from "@/app/_shared/booking/booking-utils/suite-sections";
import styles from "./SuiteDetailsTabs.module.scss";

/* O fio aceso ocupa o meio da aba: 16% de folga de cada lado. */
const FIO_INSET = 0.16;

/*
 * As três gavetas do computador viram, no celular, um cartão só com três abas
 * (o padrão Tabs do WAI-ARIA APG, com ativação automática): ← → andam entre as
 * abas e já mostram o conteúdo, Home e End vão às pontas, e só a aba ativa
 * entra no Tab. O fio aceso desliza até a aba nova; o conteúdo novo entra com
 * um fade, e a altura do cartão anda até a do conteúdo novo.
 */
export default function SuiteDetailsTabs({ suite }: { suite: SuiteView }) {
  const sections = suiteSections(suite);
  const [active, setActive] = useState<SectionId>(sections[0].id);
  const [fio, setFio] = useState<CSSProperties>({});
  const [height, setHeight] = useState<number | null>(null);
  const tabs = useRef<Partial<Record<SectionId, HTMLButtonElement | null>>>({});
  const inner = useRef<HTMLDivElement>(null);
  const baseId = useId();
  const current = sections.find((section) => section.id === active) ?? sections[0];

  /* O fio mede a aba ativa: começo e largura, menos a folga. */
  useLayoutEffect(() => {
    const tab = tabs.current[active];
    if (!tab) return;
    const inset = tab.offsetWidth * FIO_INSET;
    setFio({ "--fio-x": `${tab.offsetLeft + inset}px`, "--fio-w": `${tab.offsetWidth - 2 * inset}px` } as CSSProperties);
  }, [active]);

  /* A altura do painel segue o conteúdo (troca de aba, fonte que carrega). */
  useEffect(() => {
    const node = inner.current;
    if (!node || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(() => setHeight(node.offsetHeight));
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  /* Ativação automática: a aba nova já mostra o conteúdo e leva o foco. */
  function select(id: SectionId): void {
    setActive(id);
    tabs.current[id]?.focus();
  }

  /* ← → dão a volta nas pontas; Home e End vão à primeira e à última aba. */
  function handleKey(event: KeyboardEvent<HTMLButtonElement>): void {
    const at = sections.findIndex((section) => section.id === active);
    const last = sections.length - 1;
    const target = {
      ArrowRight: at === last ? 0 : at + 1,
      ArrowLeft: at === 0 ? last : at - 1,
      Home: 0,
      End: last,
    }[event.key];
    if (target === undefined) return;
    event.preventDefault();
    select(sections[target].id);
  }

  return (
    <div className={styles.root} data-theme-piece="">
      <div className={styles.tabs} role="tablist" aria-label="Detalhes da suíte" style={fio}>
        {sections.map(({ id, tabLabel }) => {
          const isActive = id === active;
          return (
            <button
              key={id}
              ref={(node) => {
                tabs.current[id] = node;
              }}
              id={`${baseId}-tab-${id}`}
              type="button"
              role="tab"
              className={styles.tab}
              aria-selected={isActive}
              aria-controls={`${baseId}-panel`}
              tabIndex={isActive ? 0 : -1}
              onClick={() => setActive(id)}
              onKeyDown={handleKey}
            >
              {tabLabel}
            </button>
          );
        })}
        <i className={styles.fio} aria-hidden="true" />
      </div>

      <div className={styles.frame} style={height === null ? undefined : { height }}>
        <div ref={inner}>
          <div
            key={current.id}
            id={`${baseId}-panel`}
            className={styles.panel}
            role="tabpanel"
            aria-labelledby={`${baseId}-tab-${current.id}`}
            tabIndex={0}
          >
            {current.content}
          </div>
        </div>
      </div>
    </div>
  );
}
