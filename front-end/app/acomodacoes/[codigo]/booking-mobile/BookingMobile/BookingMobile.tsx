import BookingCapsule from "@/app/acomodacoes/[codigo]/booking-layout/BookingCapsule/BookingCapsule";
import BookingStage from "@/app/_shared/booking/BookingStage/BookingStage";
import type { BookingView } from "@/app/_shared/booking/booking-utils/booking-view";
import DetailsPanel from "@/app/acomodacoes/[codigo]/booking-mobile/DetailsPanel/DetailsPanel";
import SuiteThumbs from "@/app/acomodacoes/[codigo]/booking-mobile/SuiteThumbs/SuiteThumbs";
import styles from "./BookingMobile.module.scss";

/*
 * A página da suíte no celular (abaixo de 880 px): uma tela só, a capa. O
 * mesmo palco do computador (BookingStage: a foto cobrindo tudo, o nome
 * grande no alto, as setas e a luz na cal), as miniaturas para pular direto
 * para uma foto, o botão "Detalhes" na linha das setas (as três abas, o Tema
 * e os Ajustes num painel que sobe) e a barra da estadia embaixo ("Ajustar"
 * abre a folha com a suíte, as datas e os hóspedes).
 *
 * A marca data-booking-mobile avisa o CSS de fora: a cápsula do Tema e dos
 * Ajustes do canto some (eles moram no painel) e o header fica sobre a foto.
 */
export default function BookingMobile({ suite, suites, stay, photo, onPhoto, onSuite, onStay, tab }: BookingView) {
  return (
    <div className={styles.root} data-booking-mobile="">
      <div className={styles.cover}>
        <BookingStage suite={suite} index={photo} onIndex={onPhoto} />
        {suite.photos.length > 1 && (
          <div className={styles.thumbs}>
            <SuiteThumbs photos={suite.photos} index={photo} onIndex={onPhoto} />
          </div>
        )}
        <DetailsPanel suite={suite} />
      </div>

      <BookingCapsule suite={suite} suites={suites} stay={stay} onSuite={onSuite} onStay={onStay} tab={tab} />
    </div>
  );
}
