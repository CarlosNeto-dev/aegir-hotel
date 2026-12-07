"use client";

import { useEffect, useId, useRef, useState, type RefObject } from "react";
import type { Booking, CancelBookingResult } from "@/app/_shared/lib/api/endpoints/bookings";
import { CANCEL_HOURS } from "@/app/_shared/lib/data/hotel-info";
import { todayInAthens } from "@/app/_shared/lib/dates";

/* Tudo o que a capa, o bilhete e o postal precisam para cancelar. */
export type CancelFlow = {
  canCancel: boolean;
  confirming: boolean;
  cancelling: boolean;
  error: string | null;
  prompt: string;
  promptId: string;
  open: () => void;
  back: () => void;
  confirm: () => Promise<boolean>;
  refs: {
    prompt: RefObject<HTMLParagraphElement | null>;
    cancel: RefObject<HTMLButtonElement | null>;
  };
};

/*
 * A pergunta da confirmação, com o nome da suíte: quando ela abre, o foco
 * vai para este parágrafo, e um leitor de tela ouve só ele. Na confirmada
 * entra o prazo do reembolso (decisão do Neto na revisão do #178). O nome
 * vem depois de dois-pontos, sem artigo: "da" quebraria com "Pavilhão da
 * Praia", e a API não diz o gênero de cada tipo.
 */
function cancelPrompt(booking: Booking): string {
  const question = `Cancelar a reserva: ${booking.accommodation.name}?`;
  if (booking.status !== "CONFIRMADA") return question;
  return `${question} Até ${CANCEL_HOURS} horas antes do check-in, o valor total é reembolsado.`;
}

/*
 * O cancelamento de uma reserva, fora de qualquer desenho: a capa, o
 * bilhete e o postal da TV usam o mesmo. Só uma estadia que ainda não
 * começou oferece cancelar; o prazo de verdade quem decide é a API.
 * `inFlight` barra o segundo clique que chega antes de o React desenhar o
 * botão ocupado. Depois de um cancelamento que deu certo, o foco não volta
 * para cá: o cartão sai da tela (vai para as canceladas), e quem decide
 * para onde o foco vai é a página.
 */
export function useCancelFlow(
  booking: Booking,
  cancelBooking: (id: string) => Promise<CancelBookingResult>,
): CancelFlow {
  const [confirming, setConfirming] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const promptId = useId();
  const inFlight = useRef(false);
  const wasOpen = useRef(false);
  const succeeded = useRef(false);
  const promptRef = useRef<HTMLParagraphElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);

  const started = booking.checkIn < todayInAthens();
  const canCancel =
    !started && (booking.status === "PENDENTE" || booking.status === "CONFIRMADA");

  useEffect(() => {
    if (confirming) {
      wasOpen.current = true;
      promptRef.current?.focus();
      return;
    }

    if (!wasOpen.current) return;

    wasOpen.current = false;
    if (succeeded.current) return;
    cancelRef.current?.focus();
  }, [confirming]);

  function open(): void {
    if (inFlight.current) return;
    setError(null);
    setConfirming(true);
  }

  function back(): void {
    if (inFlight.current) return;
    setConfirming(false);
  }

  async function confirm(): Promise<boolean> {
    if (inFlight.current) return false;

    inFlight.current = true;
    succeeded.current = false;
    setCancelling(true);
    setError(null);

    try {
      const result = await cancelBooking(booking.id);
      if (result.ok) succeeded.current = true;
      else setError(result.message);
      setConfirming(false);
      return result.ok;
    } finally {
      inFlight.current = false;
      setCancelling(false);
    }
  }

  return {
    canCancel,
    confirming,
    cancelling,
    error,
    prompt: cancelPrompt(booking),
    promptId,
    open,
    back,
    confirm,
    refs: { prompt: promptRef, cancel: cancelRef },
  };
}
