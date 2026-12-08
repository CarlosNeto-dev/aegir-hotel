"use client";

import { useEffect, useState } from "react";
import { photoSrcSet } from "@/app/_shared/lib/data/photo-paths";
import type { SuiteView } from "@/app/_shared/lib/data/suite-details";
import styles from "./BookingStage.module.scss";

type BookingStageProps = {
  suite: SuiteView;
  index: number;
  onIndex: (index: number) => void;
};

/* As setas dão a volta: depois da última vem a primeira, e o contrário. */
function wrap(index: number, total: number): number {
  return (index + total) % total;
}

/*
 * O palco da suíte: uma foto de tela cheia, o nome grande no alto e as setas
 * "‹ 1 / 2 ›" no canto. A foto nova entra com a luz na cal (a mesma faixa
 * do SuiteViewer) por cima da anterior, que fica parada embaixo até a
 * animação acabar: a troca nunca mostra o fundo. A legenda da foto vira o
 * texto alternativo dela; o contador é anunciado (aria-live), já que as
 * setas não dizem para onde foram.
 */
export default function BookingStage({ suite, index, onIndex }: BookingStageProps) {
  const photo = suite.photos[index] ?? suite.photos[0];
  const total = suite.photos.length;
  const [last, setLast] = useState(photo.src);
  const [under, setUnder] = useState<string | null>(null);

  /* A foto que saiu vira a de baixo (estado derivado: acerta no mesmo render). */
  if (last !== photo.src) {
    setUnder(last);
    setLast(photo.src);
  }

  /* Pede ao navegador todas as fotos da suíte de uma vez, antes de a pessoa usar as setas. */
  useEffect(() => {
    for (const { src } of suite.photos) new Image().src = src;
  }, [suite]);

  return (
    <div className={styles.root}>
      <div className={styles.stage}>
        <img
          key={photo.src}
          className={styles.photo}
          data-on=""
          src={photo.src}
          srcSet={photoSrcSet(photo.src)}
          sizes="100vw"
          alt={photo.caption}
          fetchPriority={index === 0 ? "high" : "auto"}
          decoding="async"
          onAnimationEnd={() => setUnder(null)}
        />
        {under && (
          <img
            key={`under-${under}`}
            className={styles.photo}
            src={under}
            srcSet={photoSrcSet(under)}
            sizes="100vw"
            alt=""
          />
        )}
        <div className={styles.shade} />
      </div>

      <h1 className={styles.title}>{suite.name}</h1>

      {total > 1 && (
        <div className={styles.arrows} data-theme-piece="">
          <button
            type="button"
            className={styles.arrow}
            aria-label="Foto anterior"
            onClick={() => onIndex(wrap(index - 1, total))}
          >
            ‹
          </button>
          <span className={styles.count} aria-live="polite">
            {index + 1} / {total}
          </span>
          <button
            type="button"
            className={styles.arrow}
            aria-label="Próxima foto"
            onClick={() => onIndex(wrap(index + 1, total))}
          >
            ›
          </button>
        </div>
      )}
    </div>
  );
}
