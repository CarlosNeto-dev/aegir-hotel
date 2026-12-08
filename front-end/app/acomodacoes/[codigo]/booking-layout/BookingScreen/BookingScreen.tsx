"use client";

import type { BookingView } from "@/app/_shared/booking/booking-utils/booking-view";
import { usePhoneHeader } from "@/app/_shared/lib/device/usePhoneHeader";
import BookingMobile from "@/app/acomodacoes/[codigo]/booking-mobile/BookingMobile/BookingMobile";
import BookingDesktop from "@/app/acomodacoes/[codigo]/booking-layout/BookingDesktop/BookingDesktop";

/*
 * Decide qual página da suíte aparece: a do celular onde o header do celular
 * aparece (abaixo de 880 px, ou até 1023 px com texto Grande ou Maior:
 * usePhoneHeader, o mesmo corte do CSS), e no resto a do computador. As duas
 * recebem os mesmos dados do BookingMain. (A TV não chega aqui: ela reserva
 * no modo reserva da landing.)
 *
 * Não pisca: a suíte só é desenhada depois que o catálogo chega da API, e
 * nessa hora o navegador já respondeu a largura da tela.
 */
export default function BookingScreen(view: BookingView) {
  const phone = usePhoneHeader();

  if (phone) return <BookingMobile {...view} />;
  return <BookingDesktop {...view} />;
}
