import type { BookingView } from "@/app/_shared/booking/booking-utils/booking-view";
import BookingCapsule from "@/app/acomodacoes/[codigo]/booking-layout/BookingCapsule/BookingCapsule";
import BookingStage from "@/app/_shared/booking/BookingStage/BookingStage";
import SuiteDrawers from "@/app/_shared/booking/SuiteDrawers/SuiteDrawers";

/*
 * A página da suíte no computador: uma tela só, sem rolagem. O palco (a foto,
 * o nome e as setas), as gavetas no alto à direita, e embaixo a cápsula da
 * estadia com a aba de reserva atrás dela.
 */
export default function BookingDesktop({ suite, suites, stay, photo, onPhoto, onSuite, onStay, tab }: BookingView) {
  return (
    <>
      <BookingStage suite={suite} index={photo} onIndex={onPhoto} />
      <SuiteDrawers key={`drawers-${suite.code}`} suite={suite} />
      <BookingCapsule suite={suite} suites={suites} stay={stay} onSuite={onSuite} onStay={onStay} tab={tab} />
    </>
  );
}
