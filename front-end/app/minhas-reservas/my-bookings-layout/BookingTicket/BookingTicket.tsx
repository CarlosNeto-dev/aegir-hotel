"use client";

import { useId } from "react";
import DangerHoldButton from "@/app/_shared/hold/DangerHoldButton/DangerHoldButton";
import type { Booking, CancelBookingResult } from "@/app/_shared/lib/api/endpoints/bookings";
import { formatPrice } from "@/app/_shared/lib/data/places";
import { todayInAthens } from "@/app/_shared/lib/dates";
import { nextStayText } from "@/app/_shared/panels/account-panel/account-utils/next-stay";
import { formatDay, plural, stayDays } from "../my-bookings-utils";
import PixPanel from "../PixPanel/PixPanel";
import { CANCEL_LABELS, useCancelFlow } from "../useCancelFlow";
import { usePixFlow, type PaymentCheck } from "../usePixFlow";
import styles from "./BookingTicket.module.scss";

type BookingTicketProps = {
  booking: Booking;
  onCancel: (id: string) => Promise<CancelBookingResult>;
  /* Chamado uma vez quando o cancelamento deu certo: a página cuida do foco. */
  onCancelled?: () => void;
  /* A próxima estadia: a capa grande no computador, o primeiro bilhete no celular. */
  cover?: boolean;
  /* O "Já paguei" do PIX: a página confere a reserva na API. */
  onCheckPayment?: (id: string) => Promise<PaymentCheck>;
};

const TEXT = {
  next: "Próxima estadia",
  confirmed: "Confirmada",
  pending: "Aguardando pagamento",
  checkIn: "Chegada",
  checkOut: "Saída",
  pay: "Pagar com PIX",
  requesting: "Gerando o QR code…",
} as const;

/*
 * Uma reserva como bilhete: a foto com o nome, o status, a chegada e a saída
 * em letra grande e um canhoto com os hóspedes, o total e o cancelamento. O
 * mesmo HTML vira a capa da próxima estadia no computador (`cover`) e um
 * cartão menor nos grupos; no celular tudo é bilhete. Quem decide a forma é
 * o CSS. A contagem ("Em 11 dias") só aparece numa confirmada que ainda não
 * começou: na pendente o que importa é o pagamento, e no passado não há o
 * que contar. Na capa, nem o "Confirmada" nem a contagem: a capa já é a
 * próxima estadia, e a foto fica limpa; o "Aguardando pagamento" fica,
 * porque pede uma ação. A pendente oferece "Pagar com PIX" (#170): um
 * disclosure que abre o QR code no canhoto, crescendo de altura 0 quando o
 * QR já chegou, para nunca abrir vazio. Cancelar é segurar a pílula até o
 * fim (a mesma de excluir a conta), com a frase do que acontece embaixo;
 * depois do prazo, a frase de quando ele terminou fica no lugar dela.
 * Enquanto o cancelamento está indo, o PIX sai de cena.
 */
export default function BookingTicket({
  booking,
  onCancel,
  onCancelled,
  cover = false,
  onCheckPayment,
}: BookingTicketProps) {
  const headingId = useId();
  const noteId = useId();
  const flow = useCancelFlow(booking, onCancel, onCancelled);
  const pix = usePixFlow(booking, onCheckPayment);

  const today = todayInAthens();
  const days = stayDays(booking);
  const pending = booking.status === "PENDENTE";
  const chip = pending || !cover;
  const counting = !cover && booking.status === "CONFIRMADA" && booking.checkIn >= today;
  const Heading = cover ? "h2" : "h3";
  const context = [
    booking.accommodation.name,
    `check-in ${formatDay(booking.checkIn)}`,
    `check-out ${formatDay(booking.checkOut)}`,
  ].join(", ");

  return (
    <article
      className={styles.root}
      aria-labelledby={headingId}
      data-cover={cover || undefined}
      data-status={booking.status}
      aria-busy={flow.busy || pix.requesting || undefined}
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
        {chip && (
          <div className={styles.meta}>
            <p className={styles.status} data-pending={pending || undefined}>
              {pending ? TEXT.pending : TEXT.confirmed}
            </p>
            {counting && <p className={styles.countdown}>{nextStayText(booking, today).when}</p>}
            {pending && <p className={styles.metaTotal}>{formatPrice(booking.total)}</p>}
          </div>
        )}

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
            {pix.canPay && (
              <button
                type="button"
                className={styles.pay}
                aria-label={`${pix.requesting ? TEXT.requesting : TEXT.pay}: ${context}`}
                aria-expanded={pix.open}
                aria-controls={pix.payment ? pix.panelId : undefined}
                aria-disabled={pix.requesting || flow.busy || undefined}
                onClick={() => {
                  if (!flow.busy) void pix.toggle();
                }}
              >
                {pix.requesting ? TEXT.requesting : TEXT.pay}
              </button>
            )}

            <div className={styles.hold}>
              <DangerHoldButton
                state={flow.state}
                dispatch={flow.dispatch}
                tv={false}
                labels={CANCEL_LABELS}
                canStart={flow.start}
                onFilled={() => void flow.send()}
                context={context}
                describedBy={noteId}
              />
              <p id={noteId} className={styles.note}>
                {flow.note}
              </p>
            </div>
          </div>
        )}

        {flow.closed && <p className={styles.closed}>{flow.closed}</p>}

        {flow.error && (
          <p className={styles.error} role="alert">
            {flow.error}
          </p>
        )}

        {pix.error && (
          <p className={styles.error} role="alert">
            {pix.error}
          </p>
        )}

        {pix.canPay && pix.payment && (
          <div
            id={pix.panelId}
            className={styles.pix}
            data-open={(pix.open && !flow.busy) || undefined}
            inert={!pix.open || flow.busy}
          >
            <div className={styles.pixInner}>
              <PixPanel flow={pix} canCheck={!!onCheckPayment} withTotal={false} />
            </div>
          </div>
        )}
      </div>
    </article>
  );
}
