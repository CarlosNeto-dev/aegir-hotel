import Link from "next/link";
import { CTA } from "@/app/_shared/lib/pages";
import styles from "./HeaderCta.module.scss";

/* O Reservar da pílula de computador e do header da TV. */
export default function HeaderCta() {
  return (
    <div className={styles.root}>
      <Link href={CTA.href} className={styles.link}>
        {CTA.label}
      </Link>
    </div>
  );
}
