"use client";

import { useEffect, useReducer, useRef, useState } from "react";
import { FAILED_MS, holdReducer, type HoldEvent, type HoldState } from "@/app/_shared/hold/hold-machine";
import type { DangerHoldLabels } from "@/app/_shared/hold/DangerHoldButton/DangerHoldButton";
import type { Booking, CancelBookingResult } from "@/app/_shared/lib/api/endpoints/bookings";
import { todayInAthens } from "@/app/_shared/lib/dates";
import { cancelNote, closedNote, deadlinePassed } from "@/app/minhas-reservas/my-bookings-layout/cancel-deadline";

/* As palavras da pílula de cancelar (a mesma pílula de excluir a conta). */
export const CANCEL_LABELS: DangerHoldLabels = {
  verb: "cancelar",
  keeps: "Soltar antes não cancela.",
  sending: "Cancelando…",
  failed: "Não cancelada",
  doneTop: "Feito",
  done: "Reserva cancelada",
  spokenSending: "Cancelando a reserva…",
  spokenDone: "Reserva cancelada.",
};

/* A mesma frase da recusa sem motivo da API (endpoints/bookings.ts). */
const CANCEL_FAILED = "Não foi possível cancelar a reserva. Tente de novo.";

/* Tudo o que a capa, o bilhete e o postal precisam para cancelar. */
export type CancelFlow = {
  /* A pílula aparece: pendente ou confirmada, antes de começar e dentro do prazo. */
  canCancel: boolean;
  /* O prazo já passou (só a confirmada): a frase que fica no lugar da pílula. */
  closed: string | null;
  /* O que acontece ao cancelar, embaixo da pílula. */
  note: string;
  state: HoldState;
  dispatch: (event: HoldEvent) => void;
  /* Enviando, ou já cancelada: nada de Voltar nem de outra ação no meio. */
  busy: boolean;
  error: string | null;
  start: () => boolean;
  send: () => Promise<void>;
};

/*
 * O cancelamento de uma reserva, fora de qualquer desenho: a capa, o
 * bilhete e o postal da TV usam o mesmo. Segurar a pílula até o fim é a
 * confirmação (sem a pergunta de antes). Só uma estadia que ainda não
 * começou oferece cancelar, e a confirmada só até o prazo (a mesma conta da
 * API, em cancel-deadline.ts): depois dele a página diz quando terminou, em
 * vez de oferecer uma ação que a API recusaria. Se a API recusar mesmo
 * assim (o prazo passou com a página aberta, 409), o motivo aparece e a
 * pílula volta ao repouso. Depois de um cancelamento que deu certo, quem
 * decide para onde o foco vai é a página: o cartão sai da tela.
 */
export function useCancelFlow(
  booking: Booking,
  cancelBooking: (id: string) => Promise<CancelBookingResult>,
  onCancelled?: () => void,
): CancelFlow {
  const [state, dispatch] = useReducer(holdReducer, "idle");
  const [error, setError] = useState<string | null>(null);
  const inFlight = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => () => clearTimeout(timer.current), []);

  const started = booking.checkIn < todayInAthens();
  const open = !started && (booking.status === "PENDENTE" || booking.status === "CONFIRMADA");
  const passed = open && deadlinePassed(booking);

  /* Segurar de novo apaga o motivo da recusa anterior. */
  function start(): boolean {
    setError(null);
    return true;
  }

  async function send(): Promise<void> {
    if (inFlight.current) return;
    inFlight.current = true;

    try {
      // Um erro que escapasse daqui deixaria a pílula em "Cancelando…" para sempre.
      const result = await cancelBooking(booking.id).catch(
        (): CancelBookingResult => ({ ok: false, message: CANCEL_FAILED }),
      );
      if (result.ok) {
        dispatch("accepted");
        onCancelled?.();
        return;
      }
      dispatch("refused");
      setError(result.message);
      timer.current = setTimeout(() => dispatch("reset"), FAILED_MS);
    } finally {
      inFlight.current = false;
    }
  }

  return {
    canCancel: open && !passed,
    closed: passed ? closedNote(booking) : null,
    note: cancelNote(booking),
    state,
    dispatch,
    busy: state === "sending" || state === "done",
    error,
    start,
    send,
  };
}
