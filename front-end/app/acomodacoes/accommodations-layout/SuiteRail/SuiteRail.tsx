"use client";

import Image from "next/image";
import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import { shardFor } from "@/app/_shared/catalog/catalog-shards";
import { shardPath } from "@/app/_shared/lib/data/places";
import type { SuiteView } from "@/app/_shared/lib/data/suite-details";
import { prefersLessMotion } from "@/app/_shared/lib/motion";
import { IconChevronLeft, IconChevronRight } from "@/app/_shared/site-header/header-utils/HeaderIcons/HeaderIcons";
import { stepIndex } from "../accommodations-utils";
import styles from "./SuiteRail.module.scss";

type SuiteRailProps = {
  suites: readonly SuiteView[];
  active: number;
  onSelect: (index: number) => void;
  /* Uma troca em andamento: as setas redondas ficam paradas (aria-disabled), e a pessoa vê por quê. */
  busy?: boolean;
};

/* "01", "06": o número da suíte com dois dígitos, como no contador. */
function twoDigits(value: number): string {
  return String(value).padStart(2, "0");
}

/*
 * A escolha da suíte: o contador com a barra, as setas redondas e as seis
 * fotos. O estado mora no AccommodationsMain; aqui só se pede a troca.
 */
export default function SuiteRail({ suites, active, onSelect, busy = false }: SuiteRailProps) {
  const listRef = useRef<HTMLUListElement>(null);
  const buttonsRef = useRef<(HTMLButtonElement | null)[]>([]);
  const total = suites.length;
  const atStart = active === 0;
  const atEnd = active === total - 1;
  /* O que o leitor de tela ouve na troca; vazio ao abrir, para não falar por cima da página. */
  const [spoken, setSpoken] = useState("");
  const shownFirst = useRef(active);

  /*
   * A suíte ativa mudou:
   * - se o foco estava no trilho (← e →), ele vai para a foto ativa. Ele
   *   segue a troca, não a tecla: se a troca não aconteceu (no intervalo
   *   entre trocas), o foco fica onde estava;
   * - no celular o trilho rola de lado: a foto ativa vem para o meio.
   */
  /* A troca é anunciada (nome e posição), como as paradas do mapa da ilha. */
  useEffect(() => {
    if (active === shownFirst.current) return;
    shownFirst.current = -1;
    const suite = suites[active];
    if (suite) setSpoken(`${suite.name}, ${active + 1} de ${total}`);
  }, [active]);

  useEffect(() => {
    const list = listRef.current;
    const button = buttonsRef.current[active];
    if (!list || !button) return;
    if (list.contains(document.activeElement) && document.activeElement !== button) {
      button.focus({ preventScroll: true });
    }
    if (list.scrollWidth <= list.clientWidth) return;
    const left = button.offsetLeft - (list.clientWidth - button.offsetWidth) / 2;
    list.scrollTo?.({ left, behavior: prefersLessMotion() ? "auto" : "smooth" });
  }, [active]);

  /* As setas redondas: nada durante uma troca, e nada nas pontas da lista. */
  function step(delta: -1 | 1) {
    if (busy) return;
    const next = stepIndex(active, delta, total);
    if (next !== active) onSelect(next);
  }

  /* ← e → pedem a foto do lado; o foco vai junto quando a troca acontece (efeito acima). */
  function handleKeyDown(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    const next = stepIndex(index, event.key === "ArrowLeft" ? -1 : 1, total);
    if (next !== index) onSelect(next);
  }

  return (
    <div className={styles.root}>
      <div className={styles.meta}>
        <span className={styles.count}>
          {twoDigits(active + 1)} / {twoDigits(total)}
        </span>

        <span className={styles.line} aria-hidden="true">
          <i style={{ transform: `scaleX(${(active + 1) / total})` }} />
        </span>

        <div className={styles.nav}>
          <button
            type="button"
            className={styles.arrow}
            aria-label="Suíte anterior"
            aria-disabled={atStart || busy}
            onClick={() => step(-1)}
          >
            <IconChevronLeft />
          </button>
          <button
            type="button"
            className={styles.arrow}
            aria-label="Próxima suíte"
            aria-disabled={atEnd || busy}
            onClick={() => step(1)}
          >
            <IconChevronRight />
          </button>
        </div>
      </div>

      <p className={styles.spoken} role="status">
        {spoken}
      </p>

      <ul ref={listRef} className={styles.list} aria-label="Suítes">
        {suites.map((suite, index) => (
          <li key={suite.code} className={styles.item}>
            <button
              ref={(node) => {
                buttonsRef.current[index] = node;
              }}
              type="button"
              className={styles.pick}
              aria-current={index === active ? "true" : undefined}
              onClick={() => onSelect(index)}
              onKeyDown={(event) => handleKeyDown(event, index)}
            >
              <span
                className={styles.thumb}
                style={{ "--shard": shardPath(suite.details?.shard ?? shardFor(index)) } as CSSProperties}
              >
                <Image src={suite.photoUrl} alt="" fill sizes="(min-width: 2560px) 280px, (min-width: 768px) 16vw, 45vw" />
              </span>
              <span className={styles.label}>{suite.name}</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
