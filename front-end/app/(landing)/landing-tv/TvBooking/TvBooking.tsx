"use client";

import { useState } from "react";
import { todayInAthens } from "@/app/_shared/lib/dates";
import { useSpatialKeys } from "@/app/_shared/lib/device/useSpatialKeys";
import { usePanels } from "@/app/_shared/panels/PanelProvider/PanelProvider";
import BookingStage from "@/app/acomodacoes/[codigo]/booking-layout/BookingStage/BookingStage";
import BookingTab from "@/app/acomodacoes/[codigo]/booking-layout/BookingTab/BookingTab";
import SuiteDrawers from "@/app/acomodacoes/[codigo]/booking-layout/SuiteDrawers/SuiteDrawers";
import type { BookingView } from "@/app/acomodacoes/[codigo]/booking-utils/booking-view";
import TvBookingPanel from "../TvBookingPanel/TvBookingPanel";
import styles from "./TvBooking.module.scss";

/*
 * O modo reserva da TV, dentro da landing (TvLanding): a foto e o nome como
 * no computador, as gavetas no alto à direita e o painel "Sua reserva" à
 * esquerda, uma escolha por linha. As setas levam ao controle mais perto
 * naquela direção (useSpatialKeys); com um painel lateral aberto (Entrar,
 * Ajustes), as setas são dele. A dica das teclas é a do TvLanding.
 *
 * A pílula de reserva mora no centro, embaixo, fora do painel; o resumo da
 * estadia vai para o pé do painel (foot, por portal). Enquanto a pessoa
 * segura, a vinheta escurece o resto da tela.
 *
 * A marca data-booking-tv avisa o CSS de fora (o nome no centro da tela);
 * data-tv-booking é onde o TvLanding procura algo aberto antes do Voltar.
 */
export default function TvBooking({ suite, suites, stay, photo, onPhoto, onSuite, onStay }: Omit<BookingView, "tab">) {
  const { layer } = usePanels();
  const [foot, setFoot] = useState<HTMLDivElement | null>(null);
  useSpatialKeys(!layer);

  return (
    <div className={styles.root} data-booking-tv="" data-tv-booking="">
      <BookingStage suite={suite} index={photo} onIndex={onPhoto} />
      <SuiteDrawers key={`drawers-${suite.code}`} suite={suite} />

      <div className={styles.panel}>
        <TvBookingPanel
          suite={suite}
          suites={suites}
          stay={stay}
          onSuite={onSuite}
          onStay={onStay}
          footRef={setFoot}
        />
      </div>

      <div className={styles.vignette} aria-hidden="true" />

      <div className={styles.hold}>
        <BookingTab suite={suite} stay={stay} today={todayInAthens()} infoSlot={foot} />
      </div>
    </div>
  );
}
