import { CTA } from "@/app/_shared/lib/pages";
import CurtainLink from "@/app/_shared/overlays/CurtainLink/CurtainLink";
import styles from "./HeaderCta.module.scss";

/* O Reservar da pílula de computador e do header da TV. */
export default function HeaderCta() {
  return (
    <div className={styles.root}>
      <CurtainLink href={CTA.href} className={styles.link}>
        {CTA.label}
      </CurtainLink>
    </div>
  );
}
