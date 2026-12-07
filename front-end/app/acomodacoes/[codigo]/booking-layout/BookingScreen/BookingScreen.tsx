"use client";

import { useMediaQuery } from "@/app/_shared/lib/device/useMediaQuery";
import { useTvMode } from "@/app/_shared/lib/device/useTvMode";
import BookingMobile from "../../booking-mobile/BookingMobile/BookingMobile";
import TvBooking from "@/app/(landing)/landing-tv/TvBooking/TvBooking";
import type { BookingView } from "../../booking-utils/booking-view";
import BookingDesktop from "../BookingDesktop/BookingDesktop";

/* O celular: abaixo do $header-desktop (880 px), o mesmo corte do header. */
export const MOBILE_QUERY = "(max-width: 879px)";

/*
 * Decide qual página da suíte aparece, como o LandingScreen: a TV primeiro
 * (controle remoto ou #tv), depois o celular, e no resto o computador. As três
 * recebem os mesmos dados do BookingMain.
 *
 * Não pisca: a suíte só é desenhada depois que o catálogo chega da API, e
 * nessa hora o navegador já respondeu a largura da tela.
 */
export default function BookingScreen(view: BookingView) {
  const onTv = useTvMode();
  const narrow = useMediaQuery(MOBILE_QUERY);

  if (onTv) return <TvBooking {...view} />;
  if (narrow) return <BookingMobile {...view} />;
  return <BookingDesktop {...view} />;
}
