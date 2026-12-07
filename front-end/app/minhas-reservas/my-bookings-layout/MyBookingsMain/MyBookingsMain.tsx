"use client";

import { useEffect, useId, useRef, useState } from "react";
import { useAuth } from "@/app/_shared/auth/AuthProvider/AuthProvider";
import type {
  Booking,
  CancelBookingResult,
} from "@/app/_shared/lib/api/endpoints/bookings";
import { useBookings } from "@/app/_shared/lib/api/hooks/useBookings";
import { CANCEL_HOURS } from "@/app/_shared/lib/data/hotel-info";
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
  cancel: "Cancelar reserva",
  confirmCancelPending: (name: string) => `Cancelar a reserva: ${name}?`,
  confirmCancelConfirmed: (name: string) =>
    `Cancelar a reserva: ${name}? Até ${CANCEL_HOURS} horas antes do check-in, o valor total é reembolsado.`,
  confirm: "Confirmar cancelamento",
  back: "Voltar",
  canceling: "Cancelando…",
} as const;

type BookingCardProps = {
  booking: Booking;
  onCancel: (id: string) => Promise<CancelBookingResult>;
};

/* Um cartão por reserva. A foto e o nome do tipo vêm prontos da API. */
function BookingCard({ booking, onCancel }: BookingCardProps) {
  const [confirming, setConfirming] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [cancelError, setCancelError] = useState<string | null>(null);
  const confirmationPromptId = useId();
  const cancelInFlight = useRef(false);
  const confirmationPromptRef = useRef<HTMLParagraphElement>(null);
  const cancelButtonRef = useRef<HTMLButtonElement>(null);
  const statusRef = useRef<HTMLParagraphElement>(null);
  const confirmationWasOpen = useRef(false);
  const focusStatusAfterSuccess = useRef(false);
  const canCancel =
    booking.status === "PENDENTE" || booking.status === "CONFIRMADA";
  const bookingContext = [
    booking.accommodation.name,
    `check-in ${formatDay(booking.checkIn)}`,
    `check-out ${formatDay(booking.checkOut)}`,
  ].join(", ");
  const cancelButtonName = `${TEXT.cancel}: ${bookingContext}`;
  const confirmButtonName = `${
    cancelling ? TEXT.canceling : TEXT.confirm
  }: ${bookingContext}`;
  const confirmationPrompt =
    booking.status === "CONFIRMADA"
      ? TEXT.confirmCancelConfirmed(booking.accommodation.name)
      : TEXT.confirmCancelPending(booking.accommodation.name);

  useEffect(() => {
    if (confirming) {
      confirmationWasOpen.current = true;
      confirmationPromptRef.current?.focus();
      return;
    }

    if (!confirmationWasOpen.current) return;

    const focusStatus =
      focusStatusAfterSuccess.current && booking.status === "CANCELADA";
    focusStatusAfterSuccess.current = false;
    confirmationWasOpen.current = false;

    if (focusStatus) {
      statusRef.current?.focus();
    } else {
      cancelButtonRef.current?.focus();
    }
  }, [booking.status, confirming]);

  async function handleConfirmCancel() {
    if (cancelInFlight.current) return;

    cancelInFlight.current = true;
    setCancelling(true);
    setCancelError(null);

    try {
      const result = await onCancel(booking.id);
      if (result.ok) {
        focusStatusAfterSuccess.current = true;
      } else {
        setCancelError(result.message);
      }
      setConfirming(false);
    } finally {
      cancelInFlight.current = false;
      setCancelling(false);
    }
  }

  return (
    <article
      className={styles.card}
      data-status={booking.status}
      aria-busy={cancelling || undefined}
    >
      <img
        className={styles.photo}
        src={booking.accommodation.photoUrl}
        alt=""
        loading="lazy"
        decoding="async"
      />

      <div className={styles.body}>
        <p ref={statusRef} className={styles.status} tabIndex={-1}>
          {STATUS_LABELS[booking.status]}
        </p>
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

        {canCancel && (
          <div className={styles.cancel}>
            {confirming ? (
              <>
                <p
                  ref={confirmationPromptRef}
                  id={confirmationPromptId}
                  className={styles.cancelPrompt}
                  tabIndex={-1}
                >
                  {confirmationPrompt}
                </p>
                <div className={styles.cancelActions}>
                  <button
                    type="button"
                    className={styles.cancelConfirm}
                    onClick={handleConfirmCancel}
                    aria-label={confirmButtonName}
                    aria-describedby={confirmationPromptId}
                    aria-disabled={cancelling || undefined}
                  >
                    {cancelling ? TEXT.canceling : TEXT.confirm}
                  </button>
                  <button
                    type="button"
                    className={styles.action}
                    onClick={() => {
                      if (cancelInFlight.current) return;
                      setConfirming(false);
                    }}
                    aria-describedby={confirmationPromptId}
                    aria-disabled={cancelling || undefined}
                  >
                    {TEXT.back}
                  </button>
                </div>
              </>
            ) : (
              <button
                ref={cancelButtonRef}
                type="button"
                className={styles.action}
                aria-label={cancelButtonName}
                onClick={() => {
                  if (cancelInFlight.current) return;
                  setCancelError(null);
                  setConfirming(true);
                }}
                aria-disabled={cancelling || undefined}
              >
                {TEXT.cancel}
              </button>
            )}
            {cancelError && (
              <p className={styles.cancelError} role="alert">
                {cancelError}
              </p>
            )}
          </div>
        )}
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
              <BookingCard booking={booking} onCancel={bookings.cancelBooking} />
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
