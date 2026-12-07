"use client";

import { useMediaQuery } from "@/app/_shared/lib/device/useMediaQuery";
import BookingMobile from "../../booking-mobile/BookingMobile/BookingMobile";
import type { BookingView } from "../../booking-utils/booking-view";
import BookingDesktop from "../BookingDesktop/BookingDesktop";

/* O celular: abaixo do $header-desktop (880 px), o mesmo corte do header. */
export const MOBILE_QUERY = "(max-width: 879px)";

/*
 * Decide qual página da suíte aparece: o celular abaixo de 880 px, e no resto
 * o computador. As duas recebem os mesmos dados do BookingMain. (A TV não
 * chega aqui: ela reserva no modo reserva da landing.)
 *
 * Não pisca: a suíte só é desenhada depois que o catálogo chega da API, e
 * nessa hora o navegador já respondeu a largura da tela.
 */
export default function BookingScreen(view: BookingView) {
  const narrow = useMediaQuery(MOBILE_QUERY);

  if (narrow) return <BookingMobile {...view} />;
  return <BookingDesktop {...view} />;
}
