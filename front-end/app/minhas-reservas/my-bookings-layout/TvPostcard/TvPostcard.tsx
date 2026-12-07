"use client";

import { useEffect, useId, useRef, useState } from "react";
import type { Booking, CancelBookingResult } from "@/app/_shared/lib/api/endpoints/bookings";
import { formatPrice } from "@/app/_shared/lib/data/places";
import { todayInAthens } from "@/app/_shared/lib/dates";
import { isBackKey } from "@/app/_shared/lib/keyboard";
import { formatDay, plural, postcardWhen, stayDays } from "../my-bookings-utils";
import PixPanel from "../PixPanel/PixPanel";
import { useCancelFlow } from "../useCancelFlow";
import { usePixFlow, type PaymentCheck } from "../usePixFlow";
import styles from "./TvPostcard.module.scss";

type TvPostcardProps = {
  booking: Booking;
  onCancel: (id: string) => Promise<CancelBookingResult>;
  /* Chamado uma vez quando o cancelamento deu certo. */
  onCancelled?: () => void;
  /* ◀ ▶ sobre o postal: a mesa troca de cartão. */
  onMove: (step: -1 | 1) => void;
  /* Voltar sem nada aberto: sair da página. */
  onExit?: () => void;
  /* Um painel aberto: as teclas são dele. */
  paused: boolean;
  /* O "Já paguei" do PIX: a página confere a reserva na API. */
  onCheckPayment?: (id: string) => Promise<PaymentCheck>;
};

const TEXT = {
  confirmed: "Reserva confirmada. Guarde este cartão até a chegada.",
  pending: "Aguardando pagamento",
  toPay: "A pagar",
  postmark: "Milos",
  checkIn: "Chegada",
  checkOut: "Saída",
  guests: "Hóspedes",
  total: "Total",
  imprint: "Aegir · Milos, Cíclades",
  flip: "Virar o cartão",
  cancel: "Cancelar reserva",
  confirm: "Confirmar cancelamento",
  canceling: "Cancelando…",
  back: "Voltar",
  pay: "Pagar com PIX",
  requesting: "Gerando o QR code…",
  paid: "Já paguei",
  checking: "Conferindo…",
} as const;

/* A frase da frente: o que a pessoa precisa saber da reserva, pelo status. */
function noteFor(booking: Booking, today: string): string | null {
  if (booking.status === "PENDENTE") return TEXT.pending;
  if (booking.status === "CONFIRMADA" && booking.checkIn >= today) return TEXT.confirmed;
  return null;
}

/* Anda entre os botões das ações, sem dar a volta, como as setas da TV. */
function focusSibling(container: HTMLElement, step: -1 | 1): void {
  const buttons = Array.from(container.querySelectorAll("button"));
  const index = buttons.indexOf(document.activeElement as HTMLButtonElement);
  buttons[Math.min(Math.max(index + step, 0), buttons.length - 1)]?.focus();
}

/*
 * O postal em foco na TV. A frente é o verso de um postal de verdade, como
 * no estado vazio: a mensagem à esquerda (a foto pequena, a contagem, o nome
 * e a frase) e o endereço à direita (o selo, o carimbo de Milos com a data
 * da chegada e os dados). OK vira para a foto grande. As ações ficam embaixo,
 * fora do cartão: ▼ desce a elas, ▲ ou Voltar sobem. Voltar fecha antes o que
 * estiver aberto (a pergunta, as ações, a foto) e só então sai da página.
 * A mesa monta um postal novo a cada troca (key), então a foto virada e a
 * confirmação nunca passam de uma reserva para outra.
 *
 * Na pendente, "Pagar com PIX" vira o cartão para o QR code, grande, para o
 * celular ler da TV (sem o link: a TV não tem onde abrir). "Já paguei" fica
 * nas ações, ao alcance das setas. Voltar fecha o PIX antes de virar de novo.
 */
export default function TvPostcard({
  booking,
  onCancel,
  onCancelled,
  onMove,
  onExit,
  paused,
  onCheckPayment,
}: TvPostcardProps) {
  const [flipped, setFlipped] = useState(false);
  const nameId = useId();
  const cardRef = useRef<HTMLElement>(null);
  const actionsRef = useRef<HTMLDivElement>(null);
  const flipRef = useRef<HTMLButtonElement>(null);
  const payRef = useRef<HTMLButtonElement>(null);
  const flow = useCancelFlow(booking, onCancel);
  const pix = usePixFlow(booking, onCheckPayment);

  const today = todayInAthens();
  const days = stayDays(booking);
  const when = postcardWhen(booking, today);
  const note = noteFor(booking, today);
  const pending = booking.status === "PENDENTE";
  const showPix = pix.open && !!pix.payment;
  const context = [
    booking.accommodation.name,
    `check-in ${formatDay(booking.checkIn)}`,
    `check-out ${formatDay(booking.checkOut)}`,
  ].join(", ");

  useEffect(() => {
    if (!paused) cardRef.current?.focus({ preventScroll: true });
  }, [paused]);

  useEffect(() => {
    function onKey(event: KeyboardEvent): void {
      if (paused || event.altKey || event.ctrlKey || event.metaKey) return;

      const card = cardRef.current;
      const actions = actionsRef.current;
      if (!card || !actions) return;
      const inActions = actions.contains(document.activeElement);

      if (isBackKey(event)) {
        event.preventDefault();
        if (flow.cancelling) return;
        if (flow.confirming) flow.back();
        else if (inActions) card.focus({ preventScroll: true });
        else if (showPix) void pix.toggle();
        else if (flipped) setFlipped(false);
        else onExit?.();
        return;
      }

      const step = event.key === "ArrowLeft" ? -1 : event.key === "ArrowRight" ? 1 : 0;
      if (step !== 0) {
        event.preventDefault();
        if (inActions) focusSibling(actions, step);
        else onMove(step);
        return;
      }

      if (event.key === "ArrowDown" && !inActions) {
        event.preventDefault();
        (payRef.current ?? flow.refs.cancel.current ?? flipRef.current)?.focus();
      } else if (event.key === "ArrowUp" && inActions && !flow.confirming) {
        event.preventDefault();
        card.focus({ preventScroll: true });
      } else if (event.key === "Enter" && !inActions) {
        event.preventDefault();
        setFlipped((value) => !value);
      }
    }

    window.addEventListener("keydown", onKey, { capture: true });
    return () => window.removeEventListener("keydown", onKey, { capture: true });
  }, [paused, flipped, flow, pix, showPix, onMove, onExit]);

  async function handleConfirm(): Promise<void> {
    if (await flow.confirm()) onCancelled?.();
  }

  return (
    <article
      ref={cardRef}
      className={styles.root}
      aria-labelledby={nameId}
      aria-current="true"
      aria-busy={flow.cancelling || pix.requesting || undefined}
      tabIndex={-1}
    >
      <div
        className={styles.card}
        data-side={flipped || showPix ? "back" : "front"}
        data-status={booking.status}
      >
        <div className={styles.front} aria-hidden={flipped || showPix || undefined}>
          <div className={styles.message}>
            <img className={styles.photo} src={booking.accommodation.photoUrl} alt="" decoding="async" />
            {when && <p className={styles.when}>{when}</p>}
            <h2 id={nameId} className={styles.name}>
              {booking.accommodation.name}
            </h2>
            {note && <p className={styles.note}>{note}</p>}
          </div>

          <span className={styles.divider} />

          <div className={styles.address}>
            <div className={styles.marks} aria-hidden="true">
              <span className={styles.postmark}>
                <span>{TEXT.postmark}</span>
                <span className={styles.postmarkDay}>{days.checkIn.date}</span>
                <span>{booking.checkIn.slice(0, 4)}</span>
              </span>
              <span className={styles.stamp}>
                <img src={booking.accommodation.photoUrl} alt="" decoding="async" />
                {pending && <span className={styles.toPay}>{TEXT.toPay}</span>}
              </span>
            </div>

            <dl className={styles.lines}>
              <div>
                <dt>{TEXT.checkIn}</dt>
                <dd>{`${days.checkIn.weekday}, ${days.checkIn.date}`}</dd>
              </div>
              <div>
                <dt>{TEXT.checkOut}</dt>
                <dd>{`${days.checkOut.weekday}, ${days.checkOut.date}`}</dd>
              </div>
              <div>
                <dt>{TEXT.guests}</dt>
                <dd>{`${booking.guests} · ${plural(days.nights, "noite", "noites")}`}</dd>
              </div>
              <div>
                <dt>{TEXT.total}</dt>
                <dd>{formatPrice(booking.total)}</dd>
              </div>
            </dl>

            <p className={styles.imprint} aria-hidden="true">
              {TEXT.imprint}
            </p>
          </div>
        </div>

        <div id={pix.panelId} className={styles.back} aria-hidden={!(flipped || showPix) || undefined}>
          {showPix ? (
            <div className={styles.pixBack}>
              <PixPanel flow={pix} withLink={false} canCheck={false} />
            </div>
          ) : (
            <>
              <img src={booking.accommodation.photoUrl} alt="" decoding="async" />
              <p>{booking.accommodation.name}</p>
            </>
          )}
        </div>
      </div>

      <div ref={actionsRef} className={styles.actions}>
        {flow.confirming ? (
          <>
            <p ref={flow.refs.prompt} id={flow.promptId} className={styles.prompt} tabIndex={-1}>
              {flow.prompt}
            </p>
            <button
              type="button"
              className={styles.danger}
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
          </>
        ) : (
          <>
            {!showPix && (
              <button ref={flipRef} type="button" className={styles.action} onClick={() => setFlipped((value) => !value)}>
                {TEXT.flip}
              </button>
            )}
            {pix.canPay && (
              <button
                ref={payRef}
                type="button"
                className={styles.action}
                aria-label={`${pix.requesting ? TEXT.requesting : TEXT.pay}: ${context}`}
                aria-expanded={pix.open}
                aria-controls={pix.panelId}
                aria-disabled={pix.requesting || undefined}
                onClick={() => void pix.toggle()}
              >
                {pix.requesting ? TEXT.requesting : TEXT.pay}
              </button>
            )}
            {showPix && onCheckPayment && (
              <button
                type="button"
                className={styles.action}
                aria-disabled={pix.checking || undefined}
                onClick={() => void pix.check()}
              >
                {pix.checking ? TEXT.checking : TEXT.paid}
              </button>
            )}
            {flow.canCancel && (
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
          </>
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
      </div>
    </article>
  );
}
