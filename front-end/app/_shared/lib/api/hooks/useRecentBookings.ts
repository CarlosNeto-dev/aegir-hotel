"use client";

import { useEffect, useRef, useState } from "react";
import { useAuth } from "@/app/_shared/auth/AuthProvider/useAuth";
import { BOOKINGS_MAX_PAGE_SIZE, fetchBookings, type Booking } from "@/app/_shared/lib/api/endpoints/bookings";

/* As reservas mais recentes e se a API tem mais além delas. */
export type RecentBookings = { bookings: Booking[]; more: boolean };

/*
 * As reservas mais recentes de quem está logado, para o bloco "Minhas
 * reservas" do painel da conta: uma página de 50 basta para contar e para
 * a pilha de fotos. Segue o mesmo ciclo do useNextBooking: busca a cada
 * abertura, guarda a anterior enquanto espera, fechado não pede nada, e
 * `generation` descarta a resposta atrasada de uma conta anterior. Trocar
 * de conta (ou sair) apaga na hora as reservas guardadas, que eram de outra
 * pessoa. Sem ninguém logado ou com erro, devolve null e o bloco fica só com
 * o rótulo.
 */
export function useRecentBookings(active: boolean): RecentBookings | null {
  const { guest } = useAuth();
  const email = guest?.email ?? null;
  const [recent, setRecent] = useState<RecentBookings | null>(null);
  const generation = useRef(0);
  const owner = useRef<string | null>(null);

  useEffect(() => {
    const current = ++generation.current;

    if (owner.current !== email) {
      owner.current = email;
      setRecent(null);
    }

    if (!email || !active) return;

    fetchBookings(null, BOOKINGS_MAX_PAGE_SIZE)
      .then((page) => {
        if (generation.current === current) {
          setRecent({ bookings: page.bookings, more: page.nextCursor !== null });
        }
      })
      .catch(() => {
        if (generation.current === current) setRecent(null);
      });
  }, [email, active]);

  return recent;
}
