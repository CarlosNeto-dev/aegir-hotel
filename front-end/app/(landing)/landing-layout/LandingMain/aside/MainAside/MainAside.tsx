"use client";

import { useEffect, useRef, type CSSProperties } from "react";
import { useActiveId } from "@/app/_shared/site-header/header-hooks/ActiveSectionProvider";
import { READING_LINE } from "@/app/_shared/site-header/header-hooks/useActiveSection";
import { NAV_ITEMS } from "@/app/_shared/site-header/header-utils/header-items";
import SectionLink from "@/app/_shared/site-header/header-utils/SectionLink/SectionLink";
import { prefersLessMotion } from "@/app/_shared/lib/motion";
import { onScrollFrame } from "@/app/_shared/lib/scroll-frame";
import { anchorTop } from "@/app/_shared/lib/section-nav";
import { twoDigits } from "../../main-utils/two-digits";
import { lightAt } from "./aside-light";
import styles from "./MainAside.module.scss";

/* Quantas paradas existem: o CSS usa --count para espalhar as paradas por igual no fio. */
const COUNT = { "--count": NAV_ITEMS.length } as CSSProperties;

/*
 * O fio de luz: uma linha fina da primeira à última parada (uma por seção).
 * A linha se preenche com a rolagem da página inteira, e cada parada
 * escurece quando o preenchimento chega nela. Só a parada é clicável, e o
 * rótulo dela só aparece com o mouse em cima ou no foco: fora dela nada
 * intercepta o clique da página. Com menos movimento, a linha pula de
 * parada em parada.
 */
export default function MainAside() {
  const activeId = useActiveId();
  const rootRef = useRef<HTMLElement>(null);
  const active = Math.max(
    0,
    NAV_ITEMS.findIndex((item) => item.id === activeId),
  );

  /*
   * A cada quadro de rolagem, calcula até onde a linha vai e entrega em --at.
   * No topo da página a linha de leitura já está a 45% da tela: a 1ª seção
   * conta dali, e a linha começa na 1ª parada.
   */
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    return onScrollFrame(() => {
      const view = window.innerHeight;
      const line = window.scrollY + view * READING_LINE;
      const end = document.documentElement.scrollHeight - view + view * READING_LINE;
      const tops = NAV_ITEMS.map((item) => anchorTop(item.id));
      if (tops[0] !== null) tops[0] = Math.max(tops[0], view * READING_LINE);
      const light = lightAt(tops, line, end);
      const at = prefersLessMotion() ? light.index / Math.max(NAV_ITEMS.length - 1, 1) : light.at;
      root.style.setProperty("--at", at.toFixed(4));
    });
  }, []);

  return (
    <nav ref={rootRef} className={styles.root} aria-label="Onde você está na página" style={COUNT}>
      {/* A faixa inteira (fio e paradas) é o que a Ilha evita ao pôr os nomes do mapa. */}
      <div className={styles.track} data-aside-dot="">
        <span className={styles.trail} aria-hidden="true" />

        <ol className={styles.list}>
          {NAV_ITEMS.map((item, index) => (
            <li key={item.id} className={styles.stop} style={{ "--i": index } as CSSProperties}>
              <SectionLink
                href={item.href}
                className={styles.link}
                aria-current={item.id === activeId ? "location" : undefined}
                data-passed={index <= active ? "" : undefined}
              >
                <span className={styles.dot} aria-hidden="true" />
                <span className={styles.label}>
                  <b>{twoDigits(index + 1)}</b>
                  {item.label}
                </span>
              </SectionLink>
            </li>
          ))}
        </ol>
      </div>
    </nav>
  );
}
