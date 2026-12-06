"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { guestFacts, type SuiteView } from "@/app/_shared/lib/data/suite-details";
import PanelContent, { amenityItems } from "../PanelContent/PanelContent";
import styles from "./SuiteDrawers.module.scss";

type DrawerId = "facts" | "amenities" | "rules";

type Drawer = { id: DrawerId; title: string; hint: string | null; content: ReactNode };

/* "60 m² · Até 2": a área (quando o front sabe, sem o terraço) e os hóspedes da API. */
function factsHint(suite: SuiteView): string {
  return guestFacts(suite.details, suite.capacity)
    .filter(([label]) => label === "Área" || label === "Hóspedes")
    .map(([, value]) => value.split(" + ")[0])
    .join(" · ");
}

/* Os fatos da suíte (área, hóspedes, cama...), na ordem de guestFacts. */
function Facts({ suite }: { suite: SuiteView }) {
  return (
    <dl className={styles.facts}>
      {guestFacts(suite.details, suite.capacity).map(([label, value]) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}

/* As três gavetas na ordem da tela; a dica de cada uma aparece fechada. */
function drawersOf(suite: SuiteView): Drawer[] {
  const items = amenityItems(suite).length;
  return [
    { id: "facts", title: "A suíte", hint: factsHint(suite), content: <Facts suite={suite} /> },
    {
      id: "amenities",
      title: "O que a suíte tem",
      hint: `${items} ${items === 1 ? "item" : "itens"}`,
      content: <PanelContent id="amenities" suite={suite} />,
    },
    { id: "rules", title: "Percurso e regras", hint: null, content: <PanelContent id="rules" suite={suite} /> },
  ];
}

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

    function handleKey(event: KeyboardEvent): void {
      if (event.key !== "Escape" || !open) return;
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
      {drawersOf(suite).map(({ id, title, hint, content }) => {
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
