import type { ReactNode } from "react";
import type { SuiteView } from "@/app/_shared/lib/data/suite-details";
import type { BookingState } from "@/app/_shared/booking/booking-hooks/useBookingState";

/*
 * O que as três telas da página da suíte (computador, celular e TV) recebem.
 * O estado mora no BookingMain (useBookingState): trocar de tela (girar o
 * celular, mudar a janela) não perde a estadia nem a foto. Aqui a suíte já
 * existe, porque a tela só aparece depois do catálogo.
 */
export type BookingView = Omit<BookingState, "suite"> & {
  suite: SuiteView;
  /* A aba de reserva, que mora atrás da cápsula e sobe dela. */
  tab: ReactNode;
};
