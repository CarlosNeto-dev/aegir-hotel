import type { ReactNode } from "react";
import type { SuiteView } from "@/app/_shared/lib/data/suite-details";
import type { Stay } from "./booking-state";

/*
 * O que as três telas da página da suíte (computador, celular e TV) recebem.
 * O estado mora no BookingMain: trocar de tela (girar o celular, mudar a
 * janela) não perde a estadia nem a foto.
 */
export type BookingView = {
  suite: SuiteView;
  suites: readonly SuiteView[];
  stay: Stay;
  photo: number;
  onPhoto: (index: number) => void;
  onSuite: (code: string) => void;
  onStay: (stay: Stay) => void;
  /* A aba de reserva, que mora atrás da cápsula e sobe dela. */
  tab: ReactNode;
};
