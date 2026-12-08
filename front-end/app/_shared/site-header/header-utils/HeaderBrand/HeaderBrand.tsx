import { BRAND } from "@/app/_shared/site-header/header-utils/header-items";
import SectionLink from "@/app/_shared/site-header/header-utils/SectionLink/SectionLink";
import styles from "./HeaderBrand.module.scss";

/*
 * A marca leva à Abertura: na landing, rola até o topo; nas outras páginas,
 * volta para /#abertura (o SectionLink decide).
 */
export default function HeaderBrand() {
  return (
    <div className={styles.root}>
      <SectionLink
        href={BRAND.href}
        className={styles.link}
        aria-label={BRAND.label}
      >
        {BRAND.label}
      </SectionLink>
    </div>
  );
}
