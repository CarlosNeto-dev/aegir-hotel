"use client";

import Image from "next/image";
import type { RecentBookings } from "@/app/_shared/lib/api/hooks/useRecentBookings";
import { staysText } from "@/app/_shared/panels/account-panel/account-utils/stays-text";
import styles from "./StaysBlock.module.scss";

type StaysBlockProps = {
  recent: RecentBookings | null;
  /* O id da estadia que a faixa de cima já mostra, para não repeti-la aqui. */
  nextId: string | null;
  onOpen: () => void;
  onExplore: () => void;
};

/*
 * As fotos da pilha são pequenas: 10rem de largura em tela larga e na TV
 * (wide-or-tv no StaysBlock.module.scss), menos abaixo disso.
 */
const PHOTO_SIZES = "(min-width: 2560px) 10rem, 8rem";

/*
 * O bloco "Minhas reservas" do painel: quantas, a última e uma pilha com
 * as fotos das suítes mais recentes. Enquanto a resposta não chega (ou se
 * ela falhar), fica só o rótulo: nada de número inventado nem de aviso de
 * erro. Sem nenhuma reserva, o bloco vira um convite e leva às
 * acomodações em vez de a uma lista vazia. Quando a última reserva é a
 * mesma da faixa da próxima estadia, logo acima, o bloco não a repete:
 * mostra os nomes das suítes da pilha.
 */
export default function StaysBlock({ recent, nextId, onOpen, onExplore }: StaysBlockProps) {
  const text = recent ? staysText(recent.bookings, recent.more) : null;
  const empty = recent !== null && text === null;
  const shownAbove = text !== null && text.lastId === nextId;

  let label = "Minhas reservas";
  if (text && shownAbove) label = `Minhas reservas: ${text.count} ${text.noun}, em ${text.suites}`;
  else if (text) label = `Minhas reservas: ${text.count} ${text.noun}. A última: ${text.lastTitle}, ${text.lastDetail}`;
  if (empty) label = "Minhas reservas: Sua primeira estadia começa aqui. Ver acomodações";

  return (
    <button type="button" className={styles.root} aria-label={label} onClick={empty ? onExplore : onOpen}>
      <span className={styles.head}>
        <span className={styles.label}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
            <path d="M3 18.5V7M3 13.5h18v5M21 18.5v-3a3 3 0 0 0-3-3h-8v1M6.8 8.9a1.7 1.7 0 1 0 0 3.4 1.7 1.7 0 0 0 0-3.4z" />
          </svg>
          Minhas reservas
        </span>
        <span className={styles.open} aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
            <path d="M8 16L16 8M9 8h7v7" />
          </svg>
        </span>
      </span>

      {text && (
        <span className={styles.body}>
          <span className={styles.text}>
            <span className={styles.count}>
              <span className={styles.number}>{text.count}</span>
              <span className={styles.dim}>{text.noun}</span>
            </span>
            {shownAbove ? (
              <span className={styles.line}>{text.suites}</span>
            ) : (
              <>
                <span className={styles.line}>A última: {text.lastTitle}</span>
                <span className={`${styles.line} ${styles.dim}`}>
                  {/* Cada pedaço inteiro: a linha quebra no "·", nunca entre o "2" e "hóspedes". */}
                  {text.lastDetail.split(" · ").map((part, index) => (
                    <span key={index} className={styles.keep}>
                      {index > 0 && " · "}
                      {part}
                    </span>
                  ))}
                </span>
              </>
            )}
          </span>
          <span className={styles.stack}>
            {text.photos.map((photo) => (
              <span key={photo.code} className={styles.photo}>
                <Image src={photo.src} alt="" fill sizes={PHOTO_SIZES} />
              </span>
            ))}
          </span>
        </span>
      )}

      {empty && (
        <span className={styles.text}>
          <span className={styles.invite}>Sua primeira estadia começa aqui</span>
          <span className={`${styles.line} ${styles.dim}`}>Ver acomodações</span>
        </span>
      )}
    </button>
  );
}
