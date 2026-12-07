"use client";

import { useSpatialKeys } from "@/app/_shared/lib/device/useSpatialKeys";
import { usePanels } from "@/app/_shared/panels/PanelProvider/PanelProvider";
import BookingStage from "../../booking-layout/BookingStage/BookingStage";
import SuiteDrawers from "../../booking-layout/SuiteDrawers/SuiteDrawers";
import type { BookingView } from "../../booking-utils/booking-view";
import TvBookingPanel from "../TvBookingPanel/TvBookingPanel";
import { useIdleHint } from "@/app/_shared/lib/device/useIdleHint";
import styles from "./BookingTv.module.scss";

/*
 * A página da suíte na TV (controle remoto, ou #tv no endereço), o mockup A:
 * a foto e o nome como no computador, as gavetas no alto à direita, e o
 * painel "Sua reserva" à esquerda no lugar da cápsula, uma escolha por linha.
 * As setas levam ao controle mais perto naquela direção (useSpatialKeys);
 * com um painel lateral aberto (Entrar, Ajustes), as setas são dele. A
 * barra das teclas some com o primeiro uso e volta depois de um tempo
 * parado (useIdleHint).
 *
 * A marca data-booking-tv avisa o CSS de fora: o nome deixa livre o lado do
 * painel.
 */
export default function BookingTv({ suite, suites, stay, photo, onPhoto, onSuite, onStay, tab }: BookingView) {
  const { layer } = usePanels();
  useSpatialKeys(!layer);
  const hintShown = useIdleHint();

  return (
    <div className={styles.root} data-booking-tv="">
      <BookingStage suite={suite} index={photo} onIndex={onPhoto} />
      <SuiteDrawers key={`drawers-${suite.code}`} suite={suite} />

      <div className={styles.panel}>
        <TvBookingPanel suite={suite} suites={suites} stay={stay} onSuite={onSuite} onStay={onStay} tab={tab} />
      </div>

      <p className={styles.keys} aria-hidden="true" data-hidden={hintShown ? undefined : ""}>
        <span>
          <kbd>▲▼◀▶</kbd> mover
        </span>
        <span>
          <kbd>OK</kbd> escolher
        </span>
        <span>
          <kbd>OK</kbd> segurado: reservar
        </span>
        <span>
          <kbd>Voltar</kbd> fechar
        </span>
      </p>
    </div>
  );
}
