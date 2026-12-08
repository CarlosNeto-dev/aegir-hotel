import BookingSteps from "@/app/_shared/site-header/header-utils/BookingSteps/BookingSteps";
import HeaderBrand from "@/app/_shared/site-header/header-utils/HeaderBrand/HeaderBrand";
import styles from "./SiteHeaderBooking.module.scss";

/*
 * O header das páginas da reserva (/acomodacoes e /acomodacoes/<codigo>):
 * a marca e as etapas, na mesma pílula de vidro, em todas as larguras. Sem
 * as seções da landing e sem o "Reservar": a pessoa já está reservando.
 * No celular, o BookingSteps deixa só a etapa atual ao lado da marca.
 */
export default function SiteHeaderBooking() {
  return (
    <div className={styles.root}>
      <div className={styles.brand}>
        <HeaderBrand />
      </div>
      <BookingSteps />
    </div>
  );
}
