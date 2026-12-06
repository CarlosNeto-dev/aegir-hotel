"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { formatPrice } from "@/app/_shared/lib/data/places";
import type { SuiteView } from "@/app/_shared/lib/data/suite-details";
import styles from "./SuiteChooser.module.scss";

type SuiteChooserProps = {
  suites: readonly SuiteView[];
  current: string;
  onPick: (code: string) => void;
  /* returnFocus: o foco volta ao botão da suíte (Esc), ou já foi para outro lugar (Tab, clique). */
  onClose: (returnFocus: boolean) => void;
};

/* Para onde cada tecla leva a opção ativa; null quando a tecla não é da lista. */
function nextIndex(key: string, index: number, last: number): number | null {
  if (key === "ArrowDown") return Math.min(index + 1, last);
  if (key === "ArrowUp") return Math.max(index - 1, 0);
  if (key === "Home") return 0;
  if (key === "End") return last;
  return null;
}

/*
 * A lista de suítes, no padrão listbox do WAI-ARIA APG: o foco fica na lista
 * e aria-activedescendant aponta a opção ativa, então as setas não tiram o
 * foco do lugar. Enter ou Espaço escolhem; Esc e Tab fecham.
 */
export default function SuiteChooser({ suites, current, onPick, onClose }: SuiteChooserProps) {
  const [active, setActive] = useState(() => Math.max(suites.findIndex(({ code }) => code === current), 0));
  const list = useRef<HTMLUListElement>(null);
  const baseId = useId();

  useEffect(() => {
    list.current?.focus({ preventScroll: true });
  }, []);

  function handleKey(event: KeyboardEvent): void {
    if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      onClose(true);
      return;
    }

    if (event.key === "Tab") {
      onClose(false);
      return;
    }

    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      onPick(suites[active].code);
      return;
    }

    const target = nextIndex(event.key, active, suites.length - 1);
    if (target === null) return;
    event.preventDefault();
    setActive(target);
  }

  return (
    <ul
      ref={list}
      className={styles.root}
      role="listbox"
      tabIndex={-1}
      aria-label="Escolher a suíte"
      aria-activedescendant={`${baseId}-${active}`}
      onKeyDown={handleKey}
      onBlur={() => onClose(false)}
    >
      {suites.map((suite, index) => (
        <li
          key={suite.code}
          id={`${baseId}-${index}`}
          className={styles.option}
          role="option"
          aria-selected={suite.code === current}
          data-active={index === active || undefined}
          onPointerEnter={() => setActive(index)}
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => onPick(suite.code)}
        >
          <img className={styles.thumb} src={suite.photos[0]?.src ?? suite.photoUrl} alt="" loading="lazy" />
          <span className={styles.name}>{suite.name}</span>
          <span className={styles.rate}>{formatPrice(suite.nightlyRate)} por noite</span>
        </li>
      ))}
    </ul>
  );
}
