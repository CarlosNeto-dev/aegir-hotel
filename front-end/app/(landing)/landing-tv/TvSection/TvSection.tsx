"use client";

import { useState } from "react";
import TvArc from "@/app/(landing)/landing-tv/TvArc/TvArc";
import type { TvChapter } from "@/app/(landing)/landing-tv/tv-chapters";
import { watchScrollEdges } from "@/app/(landing)/landing-tv/tv-scroll";
import { twoDigits } from "@/app/_shared/lib/two-digits";
import styles from "./TvSection.module.scss";

type TvSectionProps = {
  chapter: TvChapter;
  number: number;
  index: number;
  onChoose: (index: number) => void;
  /* O que o OK faz nesta página (em "Onde dormir": reservar a suíte), à vista. */
  action?: { label: string; onPress: () => void };
};

/* A página leva 600 ms para entrar; trocar de novo antes disso é uma troca parada. */
const ENTER_MS = 600;

/*
 * A página de uma seção na TV: o "fragmento" escolhido com as mesmas
 * informações da seção comum (foto grande, descrição, destaques, números e a
 * linha prática), sempre inteiras: o que não cabe rola com ▼ ▲. Embaixo, a
 * faixa curva com os outros lugares da seção: ◀ ▶ troca o lugar, Voltar volta
 * para o coverflow. Com uma ação, um botão "OK · ..." embaixo do texto mostra
 * o que o OK faz (e faz o mesmo no clique).
 */
export default function TvSection({ chapter, number, index, onChoose, action }: TvSectionProps) {
  const item = chapter.items[index];

  /*
   * ◀ ▶ apertado várias vezes seguidas: cada página nova entraria do zero e a
   * tela piscaria; então, antes da anterior terminar de entrar, a nova só aparece.
   */
  const [shown, setShown] = useState({ id: item.id, at: 0, still: false });
  if (shown.id !== item.id) {
    const now = performance.now();
    setShown({ id: item.id, at: now, still: now - shown.at < ENTER_MS });
  }

  /*
   * Com destaques, os números descem para debaixo da foto: os dois juntos na
   * coluna do texto não cabiam numa TV 1920x1080. Sem destaques (Informações),
   * os números são o conteúdo e ficam ao lado do título.
   */
  const factsUnderPhoto = Boolean(item.highlights?.length);
  const facts = item.facts && item.facts.length > 0 && (
    <dl className={styles.facts}>
      {item.facts.map(([label, value]) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );

  return (
    <section className={styles.root} aria-label={chapter.label}>
      {/* Fica fora da página com key (que é recriada a cada troca): uma região
          aria-live recém-criada costuma ser ignorada pelo leitor de tela. */}
      <p className={styles.liveTitle} aria-live="polite">
        {item.label}
      </p>
      <div className={`${styles.page} ${shown.still ? styles.still : ""}`} key={item.id}>
        <div className={styles.column}>
          <div className={styles.info} data-tv-scroll="" ref={watchScrollEdges}>
            <p className={styles.kicker}>{item.kicker}</p>
            <h2 className={styles.title}>{item.label}</h2>
            {item.text && <p className={styles.text}>{item.text}</p>}

            {item.highlights && item.highlights.length > 0 && (
              <ul className={styles.highlights}>
                {item.highlights.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            )}

            {!factsUnderPhoto && facts}
            {item.note && <p className={styles.note}>{item.note}</p>}

            {action && (
              <button type="button" className={styles.action} onClick={action.onPress}>
                <span className={styles.ok} aria-hidden="true">
                  OK
                </span>
                {action.label}
              </button>
            )}
          </div>
          <p className={styles.more} aria-hidden="true">
            ▼
          </p>
        </div>

        <div className={styles.media}>
          <div
            className={styles.photo}
            role="img"
            aria-label={item.label}
            style={{ backgroundImage: `url("${item.src}")` }}
          />

          {factsUnderPhoto && facts && (
            <div className={`${styles.column} ${styles.factsColumn}`}>
              <div className={styles.info} data-tv-scroll="" ref={watchScrollEdges}>
                {facts}
              </div>
              <p className={styles.more} aria-hidden="true">
                ▼
              </p>
            </div>
          )}
        </div>
      </div>

      <p className={styles.counter} aria-hidden="true">
        {twoDigits(number)} · {chapter.label} · {index + 1} de {chapter.items.length}
      </p>

      <div className={styles.strip}>
        <TvArc
          items={chapter.items}
          index={index}
          onChoose={onChoose}
          size="small"
          active
          labelFor={(entry) => entry.label}
        />
      </div>
    </section>
  );
}
