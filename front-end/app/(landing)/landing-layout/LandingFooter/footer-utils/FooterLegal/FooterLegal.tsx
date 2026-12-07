import { ADDRESS } from "@/app/_shared/lib/data/hotel-info";
import styles from "./FooterLegal.module.scss";

/* A última linha do rodapé: o ano com o nome do hotel e o endereço. */
export default function FooterLegal() {
  return (
    <div className={styles.root}>
      <span>© 2026 Aegir Hotel</span>
      <span>
        {ADDRESS.street} · {ADDRESS.region}
      </span>
    </div>
  );
}
