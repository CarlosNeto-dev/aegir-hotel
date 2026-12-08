"use client";

import { useEffect, useId, useRef, useState } from "react";
import type { Booking } from "@/app/_shared/lib/api/endpoints/bookings";
import { requestPixPayment, type PixPayment } from "@/app/_shared/lib/api/endpoints/payments";
import { todayInAthens } from "@/app/_shared/lib/dates";

/*
 * O que a página respondeu ao "Já paguei": a reserva virou confirmada, ainda
 * está pendente, ou não deu para perguntar.
 */
export type PaymentCheck = "paid" | "pending" | "failed";

/* Tudo o que o bilhete e o postal precisam para pagar com PIX. */
export type PixFlow = {
  canPay: boolean;
  open: boolean;
  requesting: boolean;
  checking: boolean;
  payment: PixPayment | null;
  error: string | null;
  note: string | null;
  panelId: string;
  toggle: () => Promise<void>;
  check: () => Promise<void>;
};

/*
 * Quanto antes de vencer o link deixa de ser reaproveitado: quem abre o QR
 * code precisa de tempo para ler e pagar.
 */
const REUSE_MARGIN_MS = 60_000;

/*
 * As palavras dos botões do PIX, as mesmas no bilhete, no postal da TV e no
 * painel do QR code.
 */
export const PIX_TEXT = {
  pay: "Pagar com PIX",
  requesting: "Gerando o QR code…",
  paid: "Já paguei",
  checking: "Conferindo…",
} as const;

const NOTE = {
  pending: "Ainda não recebemos o pagamento. Confirme pelo link e tente de novo.",
  failed: "Não foi possível conferir o pagamento agora. Tente de novo.",
} as const;

/* O link ainda vale o bastante para mostrar o mesmo QR code. */
function stillValid(payment: PixPayment | null): boolean {
  if (!payment) return false;
  return Date.parse(payment.expiresAt) - Date.now() > REUSE_MARGIN_MS;
}

/*
 * O pagamento PIX de uma reserva, fora de qualquer desenho: o bilhete, a
 * capa e o postal da TV usam o mesmo. Só a pendente que ainda não começou
 * pode pagar; quem decide de verdade é a API. Abrir pede o QR code (ou
 * reaproveita o que ainda vale) e só então mostra o painel, para ele nunca
 * abrir vazio. "Já paguei" pergunta à página (`onCheck`), que recarrega a
 * lista: paga, a reserva muda de grupo e este bilhete sai; ainda pendente,
 * fica a frase. `inFlight` barra o segundo clique que chega antes de o
 * React desenhar o botão ocupado, e `alive` a resposta que chega depois de
 * o bilhete sair da tela.
 */
export function usePixFlow(booking: Booking, onCheck?: (id: string) => Promise<PaymentCheck>): PixFlow {
  const [open, setOpen] = useState(false);
  const [requesting, setRequesting] = useState(false);
  const [checking, setChecking] = useState(false);
  const [payment, setPayment] = useState<PixPayment | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const panelId = useId();
  const inFlight = useRef(false);
  const alive = useRef(false);

  const canPay = booking.status === "PENDENTE" && booking.checkIn >= todayInAthens();

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  async function toggle(): Promise<void> {
    if (inFlight.current) return;
    if (open) {
      setOpen(false);
      return;
    }

    setError(null);
    setNote(null);
    if (stillValid(payment)) {
      setOpen(true);
      return;
    }

    inFlight.current = true;
    setRequesting(true);
    try {
      const result = await requestPixPayment(booking.id);
      if (!alive.current) return;
      if (result.ok) {
        setPayment(result.payment);
        setOpen(true);
      } else {
        setError(result.message);
      }
    } finally {
      inFlight.current = false;
      if (alive.current) setRequesting(false);
    }
  }

  async function check(): Promise<void> {
    if (!onCheck || inFlight.current) return;

    inFlight.current = true;
    setChecking(true);
    setNote(null);
    try {
      const answer = await onCheck(booking.id);
      if (alive.current && answer !== "paid") setNote(NOTE[answer]);
    } finally {
      inFlight.current = false;
      if (alive.current) setChecking(false);
    }
  }

  return { canPay, open, requesting, checking, payment, error, note, panelId, toggle, check };
}
