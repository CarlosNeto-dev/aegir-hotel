"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { requestTvBooking, tvHomeHref } from "@/app/_shared/lib/device/tv-booking-request";

/*
 * Na TV, /acomodacoes e a página da suíte não existem como páginas: a reserva
 * é o modo reserva da landing. Este componente deixa o pedido (a suíte, ou
 * null para "Onde dormir") e troca para a landing com replace, para o Voltar
 * do controle não cair de novo aqui.
 */
export default function TvRedirect({ code }: { code: string | null }) {
  const router = useRouter();

  useEffect(() => {
    requestTvBooking({ code });
    router.replace(tvHomeHref(window.location.hash));
  }, [code, router]);

  return null;
}
