"use client";

import Image from "next/image";
import { useEffect, useState, type TransitionEvent } from "react";
import type { Booking } from "@/app/_shared/lib/api/endpoints/bookings";
import { todayInAthens } from "@/app/_shared/lib/dates";
import { nextStayText } from "../account-utils/next-stay";
import styles from "./NextStay.module.scss";

type NextStayProps = {
  booking: Booking | null;
  sizes: string;
  onOpen: () => void;
};

/*
 * Quanto a faixa espera o fim do fechamento antes de sair, quando o
 * transitionend não vem (menos movimento, ou um navegador que não anima).
 */
const CLOSE_FALLBACK_MS = 700;

/*
 * O lembrete da próxima estadia (#156, opção B do Neto): a foto da suíte
 * numa faixa, com quanto falta, o nome e as datas por cima. Sem estadia
 * não há nada, e o painel fica como sempre. Quando a resposta chega, a
 * faixa abre da altura zero até a dela (os cards descem junto, sem pulo);
 * quando a estadia some (cancelada), ela fecha do mesmo jeito antes de
 * sair. A foto entra quando termina de carregar, sobre o fundo escuro.
 */
export default function NextStay({ booking, sizes, onOpen }: NextStayProps) {
  const [shown, setShown] = useState<Booking | null>(booking);
  const [open, setOpen] = useState(false);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    if (booking) {
      setShown(booking);
      // Um quadro fechada antes de abrir: sem ele a transição não tem de onde partir.
      const frame = requestAnimationFrame(() => setOpen(true));
      return () => cancelAnimationFrame(frame);
    }

    setOpen(false);
    const timer = setTimeout(() => setShown(null), CLOSE_FALLBACK_MS);
    return () => clearTimeout(timer);
  }, [booking]);

  /* Fechada de vez: sai da página. Só a transição da própria faixa conta. */
  function settle(event: TransitionEvent<HTMLDivElement>) {
    if (event.target === event.currentTarget && !open) setShown(null);
  }

  if (!shown) return null;

  const text = nextStayText(shown, todayInAthens());

  return (
    <div className={styles.root} data-open={open ? "" : undefined} inert={!open} onTransitionEnd={settle}>
      <div className={styles.clip}>
        <div className={styles.space}>
          <button type="button" className={styles.strip} aria-label={text.label} onClick={onOpen}>
            <Image
              className={styles.photo}
              src={shown.accommodation.photoUrl}
              alt=""
              fill
              sizes={sizes}
              data-loaded={loaded ? "" : undefined}
              onLoad={() => setLoaded(true)}
            />
            <span className={styles.shade} aria-hidden="true" />
            <span className={styles.open} aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                <path d="M8 16L16 8M9 8h7v7" />
              </svg>
            </span>
            <span className={styles.text} aria-hidden="true">
              <span className={styles.when}>{text.when}</span>
              <span className={styles.title}>{text.title}</span>
              <span className={styles.detail}>{text.detail}</span>
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
