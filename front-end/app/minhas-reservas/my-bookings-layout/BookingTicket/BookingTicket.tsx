"use client";

import { useId } from "react";
import type { Booking, CancelBookingResult } from "@/app/_shared/lib/api/endpoints/bookings";
import { formatPrice } from "@/app/_shared/lib/data/places";
import { todayInAthens } from "@/app/_shared/lib/dates";
import { nextStayText } from "@/app/_shared/panels/account-panel/account-utils/next-stay";
import { formatDay, plural, stayDays } from "../my-bookings-utils";
import PixPanel from "../PixPanel/PixPanel";
import { useCancelFlow } from "../useCancelFlow";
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
  cancel: "Cancelar reserva",
  confirm: "Confirmar cancelamento",
  canceling: "Cancelando…",
  back: "Voltar",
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
 * que contar. A pendente oferece "Pagar com PIX" (#170): um disclosure que
 * abre o QR code no canhoto, crescendo de altura 0 quando o QR já chegou,
 * para nunca abrir vazio. Enquanto a pergunta do cancelamento está aberta,
 * o PIX sai de cena: uma decisão de cada vez.
 */
export default function BookingTicket({
  booking,
  onCancel,
  onCancelled,
  cover = false,
  onCheckPayment,
}: BookingTicketProps) {
  const headingId = useId();
  const flow = useCancelFlow(booking, onCancel);
  const pix = usePixFlow(booking, onCheckPayment);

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
      aria-busy={flow.cancelling || pix.requesting || undefined}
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
              <div className={styles.actions}>
                {pix.canPay && (
                  <button
                    type="button"
                    className={styles.confirm}
                    aria-label={`${pix.requesting ? TEXT.requesting : TEXT.pay}: ${context}`}
                    aria-expanded={pix.open}
                    aria-controls={pix.payment ? pix.panelId : undefined}
                    aria-disabled={pix.requesting || undefined}
                    onClick={() => void pix.toggle()}
                  >
                    {pix.requesting ? TEXT.requesting : TEXT.pay}
                  </button>
                )}
                <button
                  ref={flow.refs.cancel}
                  type="button"
                  className={styles.action}
                  aria-label={`${TEXT.cancel}: ${context}`}
                  onClick={flow.open}
                >
                  {TEXT.cancel}
                </button>
              </div>
            )}
          </div>
        )}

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
            data-open={(pix.open && !flow.confirming) || undefined}
            inert={!pix.open || flow.confirming}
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
