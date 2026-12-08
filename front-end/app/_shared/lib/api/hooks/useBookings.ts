"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useAuth } from "@/app/_shared/auth/AuthProvider/useAuth";
import {
  BOOKINGS_MAX_PAGE_SIZE,
  cancelBooking as requestCancelBooking,
  fetchBookings,
  type Booking,
  type BookingStatus,
  type CancelBookingResult,
} from "@/app/_shared/lib/api/endpoints/bookings";
import { useRefreshOnReturn } from "./useRefreshOnReturn";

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

/*
 * O estado e as ações da lista: tentar de novo, carregar mais, cancelar e
 * conferir o status de uma reserva (o "Já paguei" do PIX).
 */
export type BookingsResult = BookingsState & {
  hasMore: boolean;
  retry: () => void;
  loadMore: () => void;
  cancelBooking: (id: string) => Promise<CancelBookingResult>;
  checkStatus: (id: string) => Promise<BookingStatus | null>;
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

/* Troca a reserva pela versão nova; se ela ainda não estava na tela (página não carregada), entra no fim. */
function upsert(list: Booking[] | null, booking: Booking): Booking[] | null {
  if (!list) return null;
  if (!list.some((item) => item.id === booking.id)) return [...list, booking];
  return list.map((item) => (item.id === booking.id ? booking : item));
}

/*
 * As reservas de quem está logado, buscadas no navegador. Sem ninguém
 * logado não há pergunta à API (ela responderia 401). Trocar de conta, ou
 * entrar com a página aberta, busca de novo do começo. `generation` descarta
 * respostas que chegam depois de uma busca mais nova; `account` só muda com
 * a troca de conta, para uma conta nunca ver as reservas da outra.
 *
 * `keepList` marca a recarga silenciosa: depois de um 404/409 no
 * cancelamento, e quando a pessoa volta à aba (`useRefreshOnReturn`), porque
 * outro aparelho pode ter cancelado ou pago. Os cards ficam na tela, com o
 * aviso e o foco, até a resposta chegar. Com páginas a mais carregadas, essa
 * recarga pede de uma vez tantas reservas quantas estavam na tela (até o
 * máximo da API), para a lista não encolher. Com "Carregar mais" a caminho
 * ela espera (`pendingReload`): cortar a página no meio deixava o botão
 * preso em "Carregando…". Um cancelamento que cruzou uma recarga confere de
 * novo depois dele, porque a resposta da recarga pode ter saído antes.
 * `busy` barra o segundo clique em "Carregar mais" que chega antes de o
 * botão ficar desabilitado.
 */
export function useBookings(): BookingsResult {
  const { guest } = useAuth();
  const email = guest?.email ?? null;
  const [state, setState] = useState<BookingsState>(IDLE);
  const [attempt, setAttempt] = useState(0);
  const generation = useRef(0);
  const account = useRef(0);
  const owner = useRef<string | null>(null);
  const busy = useRef(false);
  const keepList = useRef(false);
  const pendingReload = useRef(false);
  const moreLoaded = useRef(false);
  const loaded = useRef(0);

  useEffect(() => {
    loaded.current = state.data?.length ?? 0;
  });

  useEffect(() => {
    const current = ++generation.current;
    if (owner.current !== email) {
      owner.current = email;
      account.current += 1;
    }
    busy.current = false;
    pendingReload.current = false;
    const quiet = keepList.current;
    const size = quiet && moreLoaded.current ? Math.min(loaded.current, BOOKINGS_MAX_PAGE_SIZE) : null;
    keepList.current = false;

    if (!email) {
      setState(IDLE);
      return;
    }

    if (!quiet) setState(LOADING);
    (size === null ? fetchBookings() : fetchBookings(null, size))
      .then((page) => {
        if (generation.current !== current) return;
        moreLoaded.current = size !== null;
        setState({ ...IDLE, data: page.bookings, nextCursor: page.nextCursor });
      })
      .catch(() => {
        if (generation.current === current && !quiet) setState({ ...IDLE, error: true });
      });
  }, [email, attempt]);

  const retry = useCallback(() => setAttempt((count) => count + 1), []);

  const reloadQuietly = useCallback(() => {
    if (busy.current) {
      pendingReload.current = true;
      return;
    }
    keepList.current = true;
    setAttempt((count) => count + 1);
  }, []);

  useRefreshOnReturn(reloadQuietly, Boolean(email) && state.data !== null);

  const loadMore = useCallback(() => {
    const cursor = state.nextCursor;
    if (!cursor || busy.current) return;

    const current = generation.current;
    busy.current = true;
    setState((previous) => ({ ...previous, loadingMore: true, moreError: false }));

    /* A página acabou (bem ou mal): a recarga que esperou por ela sai agora. */
    const settle = (): void => {
      busy.current = false;
      if (!pendingReload.current) return;
      pendingReload.current = false;
      reloadQuietly();
    };

    fetchBookings(cursor)
      .then((page) => {
        if (generation.current !== current) return;
        moreLoaded.current = true;
        setState((previous) => ({
          ...previous,
          data: appendNew(previous.data ?? [], page.bookings),
          nextCursor: page.nextCursor,
          loadingMore: false,
        }));
        settle();
      })
      .catch(() => {
        if (generation.current !== current) return;
        setState((previous) => ({ ...previous, loadingMore: false, moreError: true }));
        settle();
      });
  }, [state.nextCursor, reloadQuietly]);

  const cancel = useCallback(async (id: string): Promise<CancelBookingResult> => {
    const before = generation.current;
    const mine = account.current;
    const result = await requestCancelBooking(id);
    if (account.current !== mine) return result;

    if (result.ok) {
      setState((previous) => ({ ...previous, data: upsert(previous.data, result.booking) }));
      if (generation.current !== before) reloadQuietly();
    } else if (result.status === 404 || result.status === 409) {
      reloadQuietly();
    }

    return result;
  }, [reloadQuietly]);

  /*
   * O "Já paguei": busca a lista de novo, em silêncio, e diz o status que a
   * API dá agora para a reserva. A lista nova só entra se nada mais mexeu
   * nela no meio (outra busca, "Carregar mais"); senão, uma recarga normal
   * cuida disso. null é "não deu para perguntar".
   */
  const checkStatus = useCallback(async (id: string): Promise<BookingStatus | null> => {
    const before = generation.current;
    const mine = account.current;
    const size = moreLoaded.current ? Math.min(loaded.current, BOOKINGS_MAX_PAGE_SIZE) : null;

    try {
      const page = await (size === null ? fetchBookings() : fetchBookings(null, size));
      if (account.current !== mine) return null;

      if (generation.current === before && !busy.current) {
        moreLoaded.current = size !== null;
        setState((previous) => ({ ...previous, data: page.bookings, nextCursor: page.nextCursor }));
      } else {
        reloadQuietly();
      }
      return page.bookings.find((booking) => booking.id === id)?.status ?? null;
    } catch {
      return null;
    }
  }, [reloadQuietly]);

  return {
    ...state,
    hasMore: state.nextCursor !== null,
    retry,
    loadMore,
    cancelBooking: cancel,
    checkStatus,
  };
}
