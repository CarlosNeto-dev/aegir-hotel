"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useAuth } from "@/app/_shared/auth/AuthProvider/AuthProvider";
import {
  cancelBooking as requestCancelBooking,
  fetchBookings,
  type Booking,
  type CancelBookingResult,
} from "../endpoints/bookings";

/*
 * O que a tela desenha. data é null antes da primeira página (ou sem
 * ninguém logado); uma lista vazia é resposta, não erro. loadingMore e
 * moreError são só do "Carregar mais": a lista que já está na tela fica.
 */
type BookingsState = {
  data: Booking[] | null;
  nextCursor: string | null;
  error: boolean;
  loading: boolean;
  loadingMore: boolean;
  moreError: boolean;
};

/* O estado e as ações da lista: tentar de novo, carregar mais e cancelar. */
export type BookingsResult = BookingsState & {
  hasMore: boolean;
  retry: () => void;
  loadMore: () => void;
  cancelBooking: (id: string) => Promise<CancelBookingResult>;
};

const IDLE: BookingsState = {
  data: null,
  nextCursor: null,
  error: false,
  loading: false,
  loadingMore: false,
  moreError: false,
};

const LOADING: BookingsState = { ...IDLE, loading: true };

/* Junta a página nova à lista sem repetir reserva, mesmo se a API repetir uma. */
function appendNew(current: Booking[], page: Booking[]): Booking[] {
  const seen = new Set(current.map((booking) => booking.id));
  return [...current, ...page.filter((booking) => !seen.has(booking.id))];
}

/*
 * As reservas de quem está logado, buscadas no navegador. Sem ninguém
 * logado não há pergunta à API (ela responderia 401). Trocar de conta, ou
 * entrar com a página aberta, busca de novo do começo. `generation` descarta
 * respostas que chegam depois dessa troca, para uma conta nunca ver as
 * reservas da outra.
 *
 * `keepList` marca a recarga depois de um 404/409 no cancelamento: ela é
 * silenciosa, e os cards ficam na tela, com o aviso e o foco. `busy` barra o
 * segundo clique em "Carregar mais" que chega antes de o botão ficar
 * desabilitado.
 */
export function useBookings(): BookingsResult {
  const { guest } = useAuth();
  const email = guest?.email ?? null;
  const [state, setState] = useState<BookingsState>(IDLE);
  const [attempt, setAttempt] = useState(0);
  const generation = useRef(0);
  const busy = useRef(false);
  const keepList = useRef(false);

  useEffect(() => {
    const current = ++generation.current;
    busy.current = false;
    const quiet = keepList.current;
    keepList.current = false;

    if (!email) {
      setState(IDLE);
      return;
    }

    if (!quiet) setState(LOADING);
    fetchBookings()
      .then((page) => {
        if (generation.current !== current) return;
        setState({ ...IDLE, data: page.bookings, nextCursor: page.nextCursor });
      })
      .catch(() => {
        if (generation.current === current && !quiet) setState({ ...IDLE, error: true });
      });
  }, [email, attempt]);

  const retry = useCallback(() => setAttempt((count) => count + 1), []);

  const loadMore = useCallback(() => {
    const cursor = state.nextCursor;
    if (!cursor || busy.current) return;

    const current = generation.current;
    busy.current = true;
    setState((previous) => ({ ...previous, loadingMore: true, moreError: false }));

    fetchBookings(cursor)
      .then((page) => {
        if (generation.current !== current) return;
        busy.current = false;
        setState((previous) => ({
          ...previous,
          data: appendNew(previous.data ?? [], page.bookings),
          nextCursor: page.nextCursor,
          loadingMore: false,
        }));
      })
      .catch(() => {
        if (generation.current !== current) return;
        busy.current = false;
        setState((previous) => ({ ...previous, loadingMore: false, moreError: true }));
      });
  }, [state.nextCursor]);

  const cancel = useCallback(async (id: string): Promise<CancelBookingResult> => {
    const current = generation.current;
    const result = await requestCancelBooking(id);

    if (result.ok && generation.current === current) {
      setState((previous) => ({
        ...previous,
        data:
          previous.data?.map((booking) =>
            booking.id === id ? result.booking : booking,
          ) ?? null,
      }));
    } else if (
      !result.ok &&
      (result.status === 404 || result.status === 409) &&
      generation.current === current
    ) {
      keepList.current = true;
      setAttempt((count) => count + 1);
    }

    return result;
  }, []);

  return {
    ...state,
    hasMore: state.nextCursor !== null,
    retry,
    loadMore,
    cancelBooking: cancel,
  };
}
