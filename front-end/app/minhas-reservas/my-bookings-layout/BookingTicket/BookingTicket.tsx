"use client";

import { useId } from "react";
import type { Booking, CancelBookingResult } from "@/app/_shared/lib/api/endpoints/bookings";
import { formatPrice } from "@/app/_shared/lib/data/places";
import { todayInAthens } from "@/app/_shared/lib/dates";
import { nextStayText } from "@/app/_shared/panels/account-panel/account-utils/next-stay";
import { formatDay, plural, stayDays } from "../my-bookings-utils";
import { useCancelFlow } from "../useCancelFlow";
import styles from "./BookingTicket.module.scss";

type BookingTicketProps = {
  booking: Booking;
  onCancel: (id: string) => Promise<CancelBookingResult>;
  /* Chamado uma vez quando o cancelamento deu certo: a página cuida do foco. */
  onCancelled?: () => void;
  /* A próxima estadia: a capa grande no computador, o primeiro bilhete no celular. */
  cover?: boolean;
};

const TEXT = {
  next: "Próxima estadia",
  confirmed: "Confirmada",
  pending: "Aguardando pagamento",
  checkIn: "Chegada",
  checkOut: "Saída",
  cancel: "Cancelar reserva",
  confirm: "Confirmar cancelamento",
  canceling: "Cancelando…",
  back: "Voltar",
} as const;

/*
 * Uma reserva como bilhete: a foto com o nome, o status, a chegada e a saída
 * em letra grande e um canhoto com os hóspedes, o total e o cancelamento. O
 * mesmo HTML vira a capa da próxima estadia no computador (`cover`) e um
 * cartão menor nos grupos; no celular tudo é bilhete. Quem decide a forma é
 * o CSS. A contagem ("Em 11 dias") só aparece numa confirmada que ainda não
 * começou: na pendente o que importa é o pagamento, e no passado não há o
 * que contar. Nada de botão de PIX até o pagamento existir (#170).
 */
export default function BookingTicket({ booking, onCancel, onCancelled, cover = false }: BookingTicketProps) {
  const headingId = useId();
  const flow = useCancelFlow(booking, onCancel);

  const today = todayInAthens();
  const days = stayDays(booking);
  const pending = booking.status === "PENDENTE";
  const counting = booking.status === "CONFIRMADA" && booking.checkIn >= today;
  const Heading = cover ? "h2" : "h3";
  const context = [
    booking.accommodation.name,
    `check-in ${formatDay(booking.checkIn)}`,
    `check-out ${formatDay(booking.checkOut)}`,
  ].join(", ");

  async function handleConfirm(): Promise<void> {
    if (await flow.confirm()) onCancelled?.();
  }

  return (
    <article
      className={styles.root}
      aria-labelledby={headingId}
      data-cover={cover || undefined}
      data-status={booking.status}
      aria-busy={flow.cancelling || undefined}
    >
      <div className={styles.photo}>
        <img src={booking.accommodation.photoUrl} alt="" loading={cover ? "eager" : "lazy"} decoding="async" />
      </div>

      <div className={styles.head}>
        {cover && <p className={styles.kicker}>{TEXT.next}</p>}
        <Heading id={headingId} className={styles.name}>
          {booking.accommodation.name}
        </Heading>
      </div>

      <div className={styles.body}>
        <div className={styles.meta}>
          <p className={styles.status} data-pending={pending || undefined}>
            {pending ? TEXT.pending : TEXT.confirmed}
          </p>
          {counting && <p className={styles.countdown}>{nextStayText(booking, today).when}</p>}
          {pending && <p className={styles.metaTotal}>{formatPrice(booking.total)}</p>}
        </div>

        <div className={styles.days}>
          <p className={styles.day}>
            <span className={styles.dayLabel}>{TEXT.checkIn}</span>
            <span className={styles.dayDate}>{days.checkIn.date}</span>
            <span className={styles.dayWeek}>{days.checkIn.weekday}</span>
          </p>
          <p className={styles.nights}>{plural(days.nights, "noite", "noites")}</p>
          <p className={styles.day} data-end>
            <span className={styles.dayLabel}>{TEXT.checkOut}</span>
            <span className={styles.dayDate}>{days.checkOut.date}</span>
            <span className={styles.dayWeek}>{days.checkOut.weekday}</span>
          </p>
        </div>
      </div>

      <div className={styles.stub}>
        <p className={styles.summary}>
          {`${plural(booking.guests, "hóspede", "hóspedes")} · ${formatPrice(booking.total)}`}
        </p>

        {flow.canCancel && (
          <div className={styles.cancel}>
            {flow.confirming ? (
              <>
                <p ref={flow.refs.prompt} id={flow.promptId} className={styles.prompt} tabIndex={-1}>
                  {flow.prompt}
                </p>
                <div className={styles.actions}>
                  <button
                    type="button"
                    className={styles.confirm}
                    onClick={handleConfirm}
                    aria-label={`${flow.cancelling ? TEXT.canceling : TEXT.confirm}: ${context}`}
                    aria-describedby={flow.promptId}
                    aria-disabled={flow.cancelling || undefined}
                  >
                    {flow.cancelling ? TEXT.canceling : TEXT.confirm}
                  </button>
                  <button
                    type="button"
                    className={styles.action}
                    onClick={flow.back}
                    aria-describedby={flow.promptId}
                    aria-disabled={flow.cancelling || undefined}
                  >
                    {TEXT.back}
                  </button>
                </div>
              </>
            ) : (
              <button
                ref={flow.refs.cancel}
                type="button"
                className={styles.action}
                aria-label={`${TEXT.cancel}: ${context}`}
                onClick={flow.open}
              >
                {TEXT.cancel}
              </button>
            )}
          </div>
        )}

        {flow.error && (
          <p className={styles.error} role="alert">
            {flow.error}
          </p>
        )}
      </div>
    </article>
  );
}
