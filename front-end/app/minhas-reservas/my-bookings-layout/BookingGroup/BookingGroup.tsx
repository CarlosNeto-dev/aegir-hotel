"use client";

import { useId } from "react";
import type { Booking, CancelBookingResult } from "@/app/_shared/lib/api/endpoints/bookings";
import BookingTicket from "@/app/minhas-reservas/my-bookings-layout/BookingTicket/BookingTicket";
import type { PaymentCheck } from "@/app/minhas-reservas/my-bookings-hooks/usePixFlow";
import styles from "./BookingGroup.module.scss";

type BookingGroupProps = {
  title: string;
  bookings: Booking[];
  onCancel: (id: string) => Promise<CancelBookingResult>;
  onCancelled: (booking: Booking) => void;
  onCheckPayment?: (id: string) => Promise<PaymentCheck>;
};

/*
 * Um grupo da página ("A pagar", "Próximas", "Já passaram"): o título (h2)
 * e um bilhete por reserva. Grupo vazio não existe: sem reservas, nada de
 * título solto na tela. A grade se ajusta à largura que a página dá, então o
 * mesmo grupo serve na coluna ao lado da capa e na largura toda.
 */
export default function BookingGroup({ title, bookings, onCancel, onCancelled, onCheckPayment }: BookingGroupProps) {
  const titleId = useId();

  if (bookings.length === 0) return null;

  return (
    <section className={styles.root} aria-labelledby={titleId}>
      <h2 id={titleId} className={styles.title}>
        {title}
      </h2>
      <ul className={styles.list}>
        {bookings.map((booking) => (
          <li key={booking.id}>
            <BookingTicket
              booking={booking}
              onCancel={onCancel}
              onCancelled={() => onCancelled(booking)}
              onCheckPayment={onCheckPayment}
            />
          </li>
        ))}
      </ul>
    </section>
  );
}
