"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { useAuth } from "@/app/_shared/auth/AuthProvider/AuthProvider";
import type { Booking, CancelBookingResult } from "@/app/_shared/lib/api/endpoints/bookings";
import { useBookings } from "@/app/_shared/lib/api/hooks/useBookings";
import { useNextBooking } from "@/app/_shared/lib/api/hooks/useNextBooking";
import { todayInAthens } from "@/app/_shared/lib/dates";
import { tvHomeHref } from "@/app/_shared/lib/device/tv-booking-request";
import { useTvMode } from "@/app/_shared/lib/device/useTvMode";
import { goToLanding } from "@/app/_shared/lib/section-nav";
import { usePanels } from "@/app/_shared/panels/PanelProvider/PanelProvider";
import BookingGroup from "../BookingGroup/BookingGroup";
import BookingsEmpty from "../BookingsEmpty/BookingsEmpty";
import CancelledList from "../CancelledList/CancelledList";
import MyBookingsTv from "../MyBookingsTv/MyBookingsTv";
import NextStayCover from "../NextStayCover/NextStayCover";
import { groupBookings } from "../my-bookings-utils";
import styles from "./MyBookingsMain.module.scss";

/*
 * O que a página guarda de uma conta: a versão da pergunta da capa e o
 * último cancelamento. Vale só para quem estava logado quando aconteceu.
 */
type PageNotes = { owner: string | null; version: number; cancelled: { name: string } | null };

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
  cancelled: (name: string) => `Reserva cancelada: ${name}.`,
  toPay: "A pagar",
  upcoming: "Próximas",
  past: "Já passaram",
  hotelCurtain: "O hotel",
} as const;

/*
 * A próxima estadia que a capa mostra. A API de "/proxima" pode demorar a
 * saber de um cancelamento feito agora; a lista já sabe (o 200 troca a
 * reserva por ela cancelada). Se a lista diz que a estadia da capa foi
 * cancelada, a capa fecha na hora, sem esperar a nova pergunta.
 */
function liveNext(next: Booking | null, list: readonly Booking[] | null): Booking | null {
  if (!next) return null;
  const fresh = list?.find((booking) => booking.id === next.id);
  return fresh?.status === "CANCELADA" ? null : next;
}

/* As notas de uma conta que ainda não fez nada nesta página. */
function freshNotes(owner: string | null): PageNotes {
  return { owner, version: 0, cancelled: null };
}

/*
 * As reservas de quem está logado, por ordem de importância: a próxima
 * estadia como capa (a mesma do lembrete do painel, `useNextBooking`), as
 * que esperam pagamento, as que vêm, as que já passaram e, no fim, as
 * canceladas, discretas. Computador e celular são a mesma árvore (o CSS
 * muda a forma); a TV troca tudo pelos cartões-postais. Sem ninguém logado,
 * a página convida a entrar pelo painel; ao entrar, a lista aparece sem
 * recarregar.
 */
export default function MyBookingsMain() {
  const { guest, status } = useAuth();
  const { openAccountView, layer } = usePanels();
  const router = useRouter();
  const tv = useTvMode();
  const bookings = useBookings();
  const email = guest?.email ?? null;
  const [notes, setNotes] = useState<PageNotes>(() => freshNotes(email));
  const statusRef = useRef<HTMLParagraphElement>(null);
  const mine = notes.owner === email ? notes : freshNotes(email);
  const { version, cancelled } = mine;
  const next = useNextBooking(true, version);
  const { data, error, loading, hasMore, loadingMore, moreError, loadMore } = bookings;
  const cancelBooking = bookings.cancelBooking;

  const signedOut = status === "ready" && !guest;
  // A região "status" fica sempre no HTML: um leitor de tela só anuncia mudanças numa região que já existia.
  const waiting = status === "loading" || loading;
  const empty = data?.length === 0;
  const filled = !!data && data.length > 0;
  const tvBoard = tv && filled;
  const cover = liveNext(next, data);
  const groups = useMemo(
    () => groupBookings(data ?? [], cover?.id ?? null, todayInAthens()),
    [data, cover?.id],
  );
  const statusText = waiting ? TEXT.loading : cancelled ? TEXT.cancelled(cancelled.name) : "";

  /*
   * O bilhete cancelado sai da tela (vai para as canceladas), então o foco
   * não tem para onde voltar nele: vai para a frase que diz o que aconteceu.
   * Na TV não: lá o postal seguinte já pega o foco sozinho.
   */
  useEffect(() => {
    if (cancelled && !tv) statusRef.current?.focus();
  }, [cancelled, tv]);

  // Na TV não há "Carregar mais" (as setas só andam pelos postais): as páginas vêm sozinhas.
  useEffect(() => {
    if (tvBoard && hasMore && !loadingMore && !moreError) loadMore();
  }, [tvBoard, hasMore, loadingMore, moreError, loadMore]);

  /*
   * Depois de cancelar, a próxima estadia pode ser outra: a capa pergunta de
   * novo. `email` é o desta renderização: o aviso de um cancelamento que
   * termina depois de uma troca de conta fica com a conta antiga e some.
   */
  function bump(cancelledName: string | null): void {
    setNotes((previous) => {
      const base = previous.owner === email ? previous : freshNotes(email);
      const cancelled = cancelledName ? { name: cancelledName } : base.cancelled;
      return { ...base, version: base.version + 1, cancelled };
    });
  }

  function handleCancelled(booking: Booking): void {
    bump(booking.accommodation.name);
  }

  /* Uma recusa (404/409) quer dizer que a reserva mudou: a capa também pergunta de novo. */
  async function cancelAndCheck(id: string): Promise<CancelBookingResult> {
    const result = await cancelBooking(id);
    if (!result.ok && result.status !== undefined) bump(null);
    return result;
  }

  /* Voltar na TV, sem nada aberto: a landing, mantendo a prévia (#tv) se ela estava ligada. */
  function exitTv(): void {
    const href = tvHomeHref(window.location.hash);
    if (!goToLanding(TEXT.hotelCurtain, () => router.push(href))) router.push(href);
  }

  return (
    <main
      id="conteudo"
      className={styles.root}
      data-empty={empty || undefined}
      data-tv-board={tvBoard || undefined}
    >
      {!tvBoard && <h1 className={styles.title}>{TEXT.title}</h1>}

      <p
        ref={statusRef}
        className={styles.statusLine}
        role="status"
        tabIndex={-1}
        data-empty={!statusText || undefined}
      >
        {statusText}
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

      {tvBoard && (
        <MyBookingsTv
          next={cover}
          groups={groups}
          onCancel={cancelAndCheck}
          onCancelled={() => bump(null)}
          onExit={exitTv}
          paused={!!layer}
        />
      )}

      {filled && !tv && (
        <div className={styles.board}>
          <div className={styles.top}>
            <NextStayCover booking={cover} onCancel={cancelAndCheck} onCancelled={handleCancelled} />
            <BookingGroup
              title={TEXT.toPay}
              bookings={groups.toPay}
              onCancel={cancelAndCheck}
              onCancelled={handleCancelled}
            />
          </div>
          <BookingGroup
            title={TEXT.upcoming}
            bookings={groups.upcoming}
            onCancel={cancelAndCheck}
            onCancelled={handleCancelled}
          />
          <BookingGroup
            title={TEXT.past}
            bookings={groups.past}
            onCancel={cancelAndCheck}
            onCancelled={handleCancelled}
          />
          <CancelledList bookings={groups.cancelled} />
        </div>
      )}

      {data && hasMore && !tv && (
        <div className={styles.more}>
          <button
            type="button"
            className={styles.action}
            onClick={loadMore}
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
