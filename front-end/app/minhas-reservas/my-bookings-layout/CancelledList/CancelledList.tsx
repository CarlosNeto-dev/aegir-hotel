"use client";

import { useId, useState } from "react";
import type { Booking } from "@/app/_shared/lib/api/endpoints/bookings";
import { formatPrice } from "@/app/_shared/lib/data/places";
import { shortRange } from "@/app/_shared/panels/account-panel/account-utils/next-stay";
import { plural } from "../my-bookings-utils";
import styles from "./CancelledList.module.scss";

type CancelledListProps = { bookings: Booking[] };

/* Quantas fotos a dobra empilha ao lado da contagem. */
const STACK_SIZE = 3;

/*
 * Espaços que não quebram: num celular estreito a linha cinza quebrava
 * entre "R$" e o valor. A linha ainda quebra nos " · ".
 */
function keepTogether(text: string): string {
  return text.replace(/ /g, " ");
}

/*
 * As canceladas no fim da página, discretas: uma linha cinza por reserva.
 * No computador a lista fica sempre aberta, com o título "Canceladas"; no
 * celular e no tablet ela dobra num botão ("3 canceladas", com as fotos
 * empilhadas) que abre e fecha com animação (APG disclosure). Fechada, a
 * lista fica invisível para o leitor de tela e para o Tab.
 */
export default function CancelledList({ bookings }: CancelledListProps) {
  const [open, setOpen] = useState(false);
  const listId = useId();
  const titleId = useId();

  if (bookings.length === 0) return null;

  const count = plural(bookings.length, "cancelada", "canceladas");

  return (
    <section className={styles.root} aria-labelledby={titleId} data-open={open || undefined}>
      <h2 id={titleId} className={styles.title}>
        <span className={styles.label}>Canceladas</span>
        <button
          type="button"
          className={styles.toggle}
          aria-expanded={open}
          aria-controls={listId}
          onClick={() => setOpen((value) => !value)}
        >
          <span className={styles.stack} aria-hidden="true">
            {bookings.slice(0, STACK_SIZE).map((booking) => (
              <img key={booking.id} src={booking.accommodation.photoUrl} alt="" loading="lazy" />
            ))}
          </span>
          <span className={styles.count}>{count}</span>
          <span className={styles.chevron} aria-hidden="true" />
        </button>
      </h2>

      <div className={styles.fold}>
        <ul id={listId} className={styles.list}>
          {bookings.map((booking) => (
            <li key={booking.id} className={styles.item}>
              <img className={styles.thumb} src={booking.accommodation.photoUrl} alt="" loading="lazy" />
              <p className={styles.name}>{booking.accommodation.name}</p>
              <p className={styles.detail}>
                {`${shortRange(booking.checkIn, booking.checkOut)} · ${keepTogether(plural(booking.guests, "hóspede", "hóspedes"))} · ${keepTogether(formatPrice(booking.total))}`}
              </p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
