"use client";

import { useMediaQuery } from "@/app/_shared/lib/device/useMediaQuery";
import { MOBILE_QUERY } from "../BookingScreen/BookingScreen";
import styles from "./BookingSkeleton.module.scss";

/*
 * O lugar da página da suíte enquanto o catálogo não chega: o palco escuro,
 * a faixa do nome no alto e, embaixo, a cápsula (computador) ou as
 * miniaturas e a barra da estadia (celular). Sem isso a página era uma linha
 * de texto e depois aparecia inteira de uma vez.
 *
 * No celular ele já traz a marca data-booking-mobile: o header e a cápsula
 * dos Ajustes leem essa marca, e sem ela eles trocavam de forma só quando o
 * catálogo chegava. É decorativo (aria-hidden): quem avisa que está
 * carregando é o status do BookingMain.
 */
export default function BookingSkeleton() {
  const mobile = useMediaQuery(MOBILE_QUERY);

  return (
    <div
      className={styles.root}
      aria-hidden="true"
      data-skeleton=""
      data-booking-mobile={mobile ? "" : undefined}
    >
      <span className={styles.title} />
      {mobile && (
        <span className={styles.thumbs}>
          <span />
          <span />
          <span />
        </span>
      )}
      <span className={styles.bar} />
    </div>
  );
}
