"use client";

import { useEffect, useRef, useState } from "react";
import { useAuth } from "@/app/_shared/auth/AuthProvider/AuthProvider";
import { fetchNextBooking, type Booking } from "../endpoints/bookings";

/*
 * A próxima estadia de quem está logado, para o lembrete do painel da
 * conta. O painel fica montado a visita inteira (fechar só o esconde), então
 * a pergunta segue `active`: cada vez que ele abre, busca de novo, e uma
 * reserva feita ou cancelada nesta visita já aparece. Enquanto a resposta
 * não chega fica a da abertura anterior, para a faixa não piscar; fechado,
 * nada é pedido. Sem ninguém logado, sem estadia (204) ou com erro, devolve
 * null e o painel fica como sempre: um lembrete não merece aviso de erro.
 * `generation` descarta a resposta atrasada de uma conta anterior, e trocar
 * de conta (ou sair) apaga na hora a estadia guardada, que era de outra
 * pessoa.
 */
export function useNextBooking(active: boolean): Booking | null {
  const { guest } = useAuth();
  const email = guest?.email ?? null;
  const [booking, setBooking] = useState<Booking | null>(null);
  const generation = useRef(0);
  const owner = useRef<string | null>(null);

  useEffect(() => {
    const current = ++generation.current;

    if (owner.current !== email) {
      owner.current = email;
      setBooking(null);
    }

    if (!email || !active) return;

    fetchNextBooking()
      .then((next) => {
        if (generation.current === current) setBooking(next);
      })
      .catch(() => {
        if (generation.current === current) setBooking(null);
      });
  }, [email, active]);

  return booking;
}
