"use client";

import { useCallback, useEffect, useId, useMemo, useState } from "react";
import type { Booking, CancelBookingResult } from "@/app/_shared/lib/api/endpoints/bookings";
import { useIdleHint } from "@/app/_shared/lib/device/useIdleHint";
import { isBackKey } from "@/app/_shared/lib/keyboard";
import { plural } from "@/app/_shared/lib/data/number-words";
import { STATUS_LABELS, type BookingGroups } from "@/app/minhas-reservas/my-bookings-layout/my-bookings-utils";
import TvPostcard from "@/app/minhas-reservas/my-bookings-layout/TvPostcard/TvPostcard";
import type { PaymentCheck } from "@/app/minhas-reservas/my-bookings-hooks/usePixFlow";
import styles from "./MyBookingsTv.module.scss";

type MyBookingsTvProps = {
  next: Booking | null;
  groups: BookingGroups;
  onCancel: (id: string) => Promise<CancelBookingResult>;
  onCancelled?: () => void;
  onCheckPayment?: (id: string) => Promise<PaymentCheck>;
  /* Voltar sem nada aberto. */
  onExit?: () => void;
  /* Um painel aberto: as teclas são dele. */
  paused?: boolean;
};

const TEXT = {
  kicker: "Minhas reservas",
  titleStart: "Os seus cartões de ",
  titlePlace: "Milos",
  none: "Nenhuma reserva ativa.",
  toPay: "A pagar",
  hint: [
    ["◀ ▶", "trocar de cartão"],
    ["▼", "ações"],
    ["OK", "virar"],
    ["Voltar", "início"],
  ],
} as const;

/* Quantos postais ficam jogados à esquerda e quantas canceladas empilham à direita. */
const PILE_SIZE = 2;
const STACK_SIZE = 3;

/*
 * Minhas reservas na TV: uma mesa com cartões-postais, a continuação do
 * postal do estado vazio. O da vez fica grande no centro; ◀ ▶ andam pela
 * ordem da página (a próxima estadia, as a pagar, as próximas e as que já
 * passaram), sem dar a volta. Os seguintes ficam jogados à esquerda, como
 * fotos soltas (a pendente com o carimbo "A pagar"), e as canceladas numa
 * pilha cinza à direita, fora das setas: ali não há o que fazer. Os postais
 * de fora são enfeite (aria-hidden); quem fala é o postal em foco.
 */
export default function MyBookingsTv({
  next,
  groups,
  onCancel,
  onCancelled,
  onCheckPayment,
  onExit,
  paused = false,
}: MyBookingsTvProps) {
  const [index, setIndex] = useState(0);
  const titleId = useId();
  const hintShown = useIdleHint();

  const cards = useMemo(
    () => [next, ...groups.toPay, ...groups.upcoming, ...groups.past].filter((card): card is Booking => !!card),
    [next, groups],
  );
  const current = Math.min(index, cards.length - 1);
  const active = cards[current];
  const pile = [...cards.slice(current + 1), ...cards.slice(0, current)].slice(0, PILE_SIZE);
  const stack = groups.cancelled.slice(0, STACK_SIZE);

  const move = useCallback(
    (step: -1 | 1) => {
      setIndex((value) => Math.min(Math.max(Math.min(value, cards.length - 1) + step, 0), cards.length - 1));
    },
    [cards.length],
  );

  // Sem postal na mesa, ninguém mais escuta o Voltar.
  useEffect(() => {
    if (active || paused) return;

    function onKey(event: KeyboardEvent): void {
      if (!isBackKey(event)) return;
      event.preventDefault();
      onExit?.();
    }

    window.addEventListener("keydown", onKey, { capture: true });
    return () => window.removeEventListener("keydown", onKey, { capture: true });
  }, [active, paused, onExit]);

  return (
    <section className={styles.root} aria-labelledby={titleId}>
      <header className={styles.head}>
        <p className={styles.kicker}>
          {cards.length > 1 ? `${TEXT.kicker} · ${current + 1} de ${cards.length}` : TEXT.kicker}
        </p>
        <h1 id={titleId} className={styles.title}>
          {TEXT.titleStart}
          <em>{TEXT.titlePlace}</em>
        </h1>
      </header>

      <div className={styles.table}>
        {pile.length > 0 && (
          <div className={styles.pile} aria-hidden="true">
            {pile.map((card) => (
              <figure key={card.id} className={styles.loose}>
                <img src={card.accommodation.photoUrl} alt="" loading="lazy" decoding="async" />
                <figcaption>{card.accommodation.name}</figcaption>
                {card.status === "PENDENTE" && <span className={styles.seal}>{TEXT.toPay}</span>}
              </figure>
            ))}
          </div>
        )}

        <div className={styles.focus}>
          {active ? (
            <TvPostcard
              key={active.id}
              booking={active}
              onCancel={onCancel}
              onCancelled={onCancelled}
              onCheckPayment={onCheckPayment}
              onMove={move}
              onExit={onExit}
              paused={paused}
            />
          ) : (
            <p className={styles.none}>{TEXT.none}</p>
          )}
        </div>

        {stack.length > 0 && (
          <div className={styles.stack}>
            <div className={styles.stackCards} aria-hidden="true">
              {stack.map((card) => (
                <figure key={card.id} className={styles.loose}>
                  <img src={card.accommodation.photoUrl} alt="" loading="lazy" decoding="async" />
                  <figcaption>{card.accommodation.name}</figcaption>
                  <span className={styles.seal}>{STATUS_LABELS.CANCELADA}</span>
                </figure>
              ))}
            </div>
            <p className={styles.stackCount}>{plural(groups.cancelled.length, "cancelada", "canceladas")}</p>
          </div>
        )}
      </div>

      <p className={styles.hint} data-shown={hintShown || undefined} aria-hidden="true">
        {TEXT.hint.map(([key, label]) => (
          <span key={key}>
            <b>{key}</b> {label}
          </span>
        ))}
      </p>
    </section>
  );
}
