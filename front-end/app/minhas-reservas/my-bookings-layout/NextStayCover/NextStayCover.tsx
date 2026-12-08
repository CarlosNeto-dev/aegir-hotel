"use client";

import { useEffect, useRef, useState, type TransitionEvent } from "react";
import type { Booking, CancelBookingResult } from "@/app/_shared/lib/api/endpoints/bookings";
import BookingTicket from "@/app/minhas-reservas/my-bookings-layout/BookingTicket/BookingTicket";
import type { PaymentCheck } from "@/app/minhas-reservas/my-bookings-hooks/usePixFlow";
import styles from "./NextStayCover.module.scss";

type NextStayCoverProps = {
  booking: Booking | null;
  onCancel: (id: string) => Promise<CancelBookingResult>;
  onCancelled: (booking: Booking) => void;
  onCheckPayment?: (id: string) => Promise<PaymentCheck>;
};

/*
 * Quanto a capa espera o fim do fechamento antes de sair, quando o
 * transitionend não vem (menos movimento, ou um navegador que não anima).
 * O mesmo prazo do lembrete do painel (NextStay).
 */
const CLOSE_FALLBACK_MS = 700;

/*
 * A capa da próxima estadia, com a mesma regra do lembrete do painel: abre
 * da altura zero até a dela e, quando a estadia some (cancelada) ou muda,
 * fecha do mesmo jeito antes de sair. Uma troca de estadia fecha a antiga
 * e só então abre a nova, para a página nunca pular de uma foto para outra.
 * Fechada, fica `inert`: o Tab não cai num botão que está indo embora.
 */
export default function NextStayCover({ booking, onCancel, onCancelled, onCheckPayment }: NextStayCoverProps) {
  const [shown, setShown] = useState<Booking | null>(booking);
  const [open, setOpen] = useState(false);
  const target = useRef(booking);

  useEffect(() => {
    target.current = booking;

    if (!shown) {
      if (booking) setShown(booking);
      return;
    }

    if (booking?.id === shown.id) {
      if (booking !== shown) setShown(booking);
      // Um quadro fechado antes de abrir: sem ele a transição não tem de onde partir.
      const frame = requestAnimationFrame(() => setOpen(true));
      return () => cancelAnimationFrame(frame);
    }

    setOpen(false);
    const timer = setTimeout(() => setShown(target.current), CLOSE_FALLBACK_MS);
    return () => clearTimeout(timer);
  }, [booking, shown]);

  /* Fechada de vez: dá lugar à estadia nova (ou a nada). Só a transição da própria capa conta. */
  function settle(event: TransitionEvent<HTMLDivElement>): void {
    if (event.target === event.currentTarget && !open) setShown(target.current);
  }

  if (!shown) return null;

  return (
    <div
      className={styles.root}
      data-next-cover
      data-open={open || undefined}
      inert={!open}
      onTransitionEnd={settle}
    >
      <div className={styles.clip}>
        <BookingTicket
          key={shown.id}
          booking={shown}
          onCancel={onCancel}
          onCancelled={() => onCancelled(shown)}
          onCheckPayment={onCheckPayment}
          cover
        />
      </div>
    </div>
  );
}
