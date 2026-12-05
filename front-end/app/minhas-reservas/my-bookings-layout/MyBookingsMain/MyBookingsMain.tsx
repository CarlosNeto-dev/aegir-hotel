"use client";

import { useAuth } from "@/app/_shared/auth/AuthProvider/AuthProvider";
import type { Booking } from "@/app/_shared/lib/api/endpoints/bookings";
import { useBookings } from "@/app/_shared/lib/api/hooks/useBookings";
import { formatPrice } from "@/app/_shared/lib/data/places";
import { usePanels } from "@/app/_shared/panels/PanelProvider/PanelProvider";
import BookingsEmpty from "../BookingsEmpty/BookingsEmpty";
import { STATUS_LABELS, formatDay } from "../my-bookings-utils";
import styles from "./MyBookingsMain.module.scss";

const TEXT = {
  title: "Minhas reservas",
  loading: "Carregando as suas reservas…",
  signedOut: "Entre para ver as suas reservas.",
  signIn: "Entrar",
  error: "Não foi possível carregar as suas reservas.",
  retry: "Tentar novamente",
  loadMore: "Carregar mais",
  loadingMore: "Carregando…",
  moreError: "Não foi possível carregar mais reservas. Tente de novo.",
} as const;

/* Um cartão por reserva. A foto e o nome do tipo vêm prontos da API. */
function BookingCard({ booking }: { booking: Booking }) {
  return (
    <article className={styles.card} data-status={booking.status}>
      <img
        className={styles.photo}
        src={booking.accommodation.photoUrl}
        alt=""
        loading="lazy"
        decoding="async"
      />

      <div className={styles.body}>
        <p className={styles.status}>{STATUS_LABELS[booking.status]}</p>
        <h2 className={styles.name}>{booking.accommodation.name}</h2>

        <dl className={styles.facts}>
          <div>
            <dt>Check-in</dt>
            <dd>{formatDay(booking.checkIn)}</dd>
          </div>
          <div>
            <dt>Check-out</dt>
            <dd>{formatDay(booking.checkOut)}</dd>
          </div>
          <div>
            <dt>Hóspedes</dt>
            <dd>{booking.guests}</dd>
          </div>
          <div>
            <dt>Total</dt>
            <dd>{formatPrice(booking.total)}</dd>
          </div>
        </dl>
      </div>
    </article>
  );
}

/*
 * As reservas de quem está logado, da mais recente para a mais antiga,
 * inclusive as canceladas. Sem ninguém logado, a página convida a entrar
 * pelo painel da conta; ao entrar, a lista aparece sem recarregar (o hook
 * busca de novo quando a conta muda).
 */
export default function MyBookingsMain() {
  const { guest, status } = useAuth();
  const { openAccountView } = usePanels();
  const bookings = useBookings();
  const { data, error, loading, hasMore, loadingMore, moreError } = bookings;

  const signedOut = status === "ready" && !guest;
  // A região "status" fica sempre no HTML: um leitor de tela só anuncia mudanças numa região que já existia.
  const waiting = status === "loading" || loading;
  const empty = data?.length === 0;

  return (
    <main id="conteudo" className={styles.root} data-empty={empty || undefined}>
      <h1 className={styles.title}>{TEXT.title}</h1>

      <p className={styles.statusLine} role="status" data-empty={!waiting || undefined}>
        {waiting ? TEXT.loading : ""}
      </p>

      {signedOut && (
        <div className={styles.notice}>
          <p>{TEXT.signedOut}</p>
          <button type="button" className={styles.action} onClick={() => openAccountView("signIn")}>
            {TEXT.signIn}
          </button>
        </div>
      )}

      {error && (
        <div className={styles.notice} role="alert">
          <p>{TEXT.error}</p>
          <button type="button" className={styles.action} onClick={bookings.retry}>
            {TEXT.retry}
          </button>
        </div>
      )}

      {empty && <BookingsEmpty />}

      {data && data.length > 0 && (
        <ul className={styles.list}>
          {data.map((booking) => (
            <li key={booking.id}>
              <BookingCard booking={booking} />
            </li>
          ))}
        </ul>
      )}

      {data && hasMore && (
        <div className={styles.more}>
          <button
            type="button"
            className={styles.action}
            onClick={bookings.loadMore}
            disabled={loadingMore}
            aria-busy={loadingMore || undefined}
          >
            {loadingMore ? TEXT.loadingMore : TEXT.loadMore}
          </button>
          {moreError && (
            <p className={styles.moreError} role="alert">
              {TEXT.moreError}
            </p>
          )}
        </div>
      )}
    </main>
  );
}
