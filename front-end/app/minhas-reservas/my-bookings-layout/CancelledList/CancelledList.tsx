"use client";

import { useId, useState } from "react";
import type { Booking } from "@/app/_shared/lib/api/endpoints/bookings";
import { formatPrice } from "@/app/_shared/lib/data/places";
import { shortRange } from "@/app/_shared/booking/booking-utils/next-stay";
import { plural } from "@/app/_shared/lib/data/number-words";
import styles from "./CancelledList.module.scss";

type CancelledListProps = { bookings: Booking[] };

/* Quantas fotos a dobra empilha ao lado da contagem. */
const STACK_SIZE = 3;

/* Quantas canceladas ficam à mostra; as outras esperam "Ver as outras". */
const RECENT_SIZE = 3;

const TEXT = {
  showRest: (rest: number) => (rest === 1 ? "Ver a outra" : `Ver as outras ${rest}`),
  showRecent: `Mostrar só as ${RECENT_SIZE} recentes`,
} as const;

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
 *
 * Só as 3 mais recentes ficam à mostra: a API manda as reservas da mais nova
 * para a mais antiga, e a lista guarda essa ordem. As outras dobram embaixo
 * delas, com a mesma animação, atrás de "Ver as outras N"; aberto, o mesmo
 * botão vira "Mostrar só as 3 recentes".
 */
export default function CancelledList({ bookings }: CancelledListProps) {
  const [open, setOpen] = useState(false);
  const [restOpen, setRestOpen] = useState(false);
  const listId = useId();
  const restId = useId();
  const titleId = useId();

  if (bookings.length === 0) return null;

  const count = plural(bookings.length, "cancelada", "canceladas");
  const recent = bookings.slice(0, RECENT_SIZE);
  const rest = bookings.slice(RECENT_SIZE);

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
        <div id={listId} className={styles.list}>
          <ul className={styles.items}>{recent.map(renderItem)}</ul>

          {rest.length > 0 && (
            <div className={styles.rest} data-more-open={restOpen || undefined}>
              <div className={styles.restFold}>
                <ul id={restId} className={styles.restList}>
                  {rest.map(renderItem)}
                </ul>
              </div>
              <button
                type="button"
                className={styles.more}
                aria-expanded={restOpen}
                aria-controls={restId}
                onClick={() => setRestOpen((value) => !value)}
              >
                {restOpen ? TEXT.showRecent : TEXT.showRest(rest.length)}
                <span className={styles.chevron} aria-hidden="true" />
              </button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

/* Uma cancelada: a foto cinza, o nome e a linha de datas, hóspedes e valor. */
function renderItem(booking: Booking) {
  return (
    <li key={booking.id} className={styles.item}>
      <img className={styles.thumb} src={booking.accommodation.photoUrl} alt="" loading="lazy" />
      <p className={styles.name}>{booking.accommodation.name}</p>
      <p className={styles.detail}>
        {`${shortRange(booking.checkIn, booking.checkOut)} · ${keepTogether(plural(booking.guests, "hóspede", "hóspedes"))} · ${keepTogether(formatPrice(booking.total))}`}
      </p>
    </li>
  );
}
