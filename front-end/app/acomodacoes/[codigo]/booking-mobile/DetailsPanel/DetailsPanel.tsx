"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import type { SuiteView } from "@/app/_shared/lib/data/suite-details";
import SettingsButton from "@/app/_shared/settings-capsule/SettingsButton/SettingsButton";
import ThemeToggle from "@/app/_shared/settings-capsule/ThemeToggle/ThemeToggle";
import SuiteDetailsTabs from "@/app/acomodacoes/[codigo]/booking-mobile/SuiteDetailsTabs/SuiteDetailsTabs";
import styles from "./DetailsPanel.module.scss";

/* A folga entre o fim do título e o topo do painel aberto. */
const TITLE_GAP = 12;

/*
 * Onde o título da capa termina, em px do topo da tela. O painel aberto
 * para logo abaixo dele, para o nome da suíte nunca ficar coberto (ele tem
 * uma, duas ou três linhas, conforme a largura e o tamanho do texto).
 */
function titleBottom(from: HTMLElement): number | null {
  const title = from.closest("[data-booking-mobile]")?.querySelector("h1");
  return title ? title.getBoundingClientRect().bottom : null;
}

/*
 * Um diálogo modal aberto por cima (os Ajustes, que este painel abre) cuida
 * do próprio Esc e dos próprios toques. Se o painel fechasse junto, o foco
 * que o diálogo devolve ao botão Ajustes cairia num painel já inert.
 */
function inDialog(target: EventTarget | null): boolean {
  return target instanceof Element && target.closest('[aria-modal="true"]') !== null;
}

/*
 * O "Detalhes" da capa do celular (o padrão disclosure do WAI-ARIA APG:
 * aria-expanded e aria-controls). O botão mora na linha das setas, com o
 * mesmo vidro; o painel sobe dele, do tamanho do conteúdo, e rola por dentro
 * só quando passa do título. Dentro: as três abas e, no pé, o Tema e os
 * Ajustes de sempre (a cápsula do canto some nesta página). Esc ou um toque
 * fora fecham. Fechado, o painel é inert: fica no HTML para a animação, mas
 * fora do Tab e do leitor de tela.
 */
export default function DetailsPanel({ suite }: { suite: SuiteView }) {
  const [open, setOpen] = useState(false);
  const [top, setTop] = useState<number | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const panelId = useId();

  const style = top === null ? undefined : ({ "--panel-top": `${top}px` } as CSSProperties);

  /* Mede o título ao abrir e a cada mudança de tamanho da tela. */
  useLayoutEffect(() => {
    if (!open) return;
    const node = root.current;
    if (!node) return;

    const measure = () => {
      const bottom = titleBottom(node);
      setTop(bottom === null ? null : Math.round(bottom + TITLE_GAP));
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [open]);

  useEffect(() => {
    if (!open) return;

    function handleKey(event: KeyboardEvent): void {
      if (event.key !== "Escape" || inDialog(event.target)) return;
      setOpen(false);
      button.current?.focus();
    }

    function handlePointer(event: PointerEvent): void {
      if (inDialog(event.target) || root.current?.contains(event.target as Node)) return;
      setOpen(false);
    }

    document.addEventListener("keydown", handleKey);
    document.addEventListener("pointerdown", handlePointer);
    return () => {
      document.removeEventListener("keydown", handleKey);
      document.removeEventListener("pointerdown", handlePointer);
    };
  }, [open]);

  return (
    <div ref={root} className={styles.root} data-open={open || undefined} style={style}>
      <button
        ref={button}
        type="button"
        className={styles.toggle}
        data-theme-piece=""
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen(!open)}
      >
        Detalhes
        <i className={styles.chevron} aria-hidden="true" />
      </button>

      <div id={panelId} className={styles.panel} data-theme-piece="" inert={!open}>
        <SuiteDetailsTabs key={`tabs-${suite.code}`} suite={suite} />
        <div className={styles.foot}>
          <ThemeToggle />
          <span className={styles.divider} aria-hidden="true" />
          <SettingsButton />
        </div>
      </div>
    </div>
  );
}
