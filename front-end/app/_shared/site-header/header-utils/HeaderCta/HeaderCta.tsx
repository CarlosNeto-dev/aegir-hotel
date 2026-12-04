import Link from "next/link";
import { CTA } from "@/app/_shared/lib/pages";
import styles from "./HeaderCta.module.scss";

export default function HeaderCta() {
  return (
    <div className={styles.root}>
      <Link href={CTA.href} className={styles.link}>
        {CTA.label}
      </Link>
    </div>
  );
}
