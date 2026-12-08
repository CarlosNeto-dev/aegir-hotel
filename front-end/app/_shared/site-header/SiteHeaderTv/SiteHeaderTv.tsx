import HeaderAccount from "@/app/_shared/site-header/header-utils/HeaderAccount/HeaderAccount";
import HeaderBrand from "@/app/_shared/site-header/header-utils/HeaderBrand/HeaderBrand";
import HeaderCta from "@/app/_shared/site-header/header-utils/HeaderCta/HeaderCta";
import HeaderNavList from "@/app/_shared/site-header/header-utils/HeaderNavList/HeaderNavList";
import { NAV_LEFT, NAV_RIGHT } from "@/app/_shared/site-header/header-utils/header-items";
import styles from "./SiteHeaderTv.module.scss";

/*
 * O header da TV na landing: a conta de um lado, o Reservar do outro e, no
 * meio, a face com as seções divididas dos dois lados da marca.
 */
export default function SiteHeaderTv() {
  return (
    <div className={styles.root} data-tv-header="">
      <div className={styles.account}>
        <HeaderAccount variant="tv" />
      </div>

      <div className={styles.face}>
        <div className={styles.navLeft}>
          <nav aria-label="Seções da página, início">
            <HeaderNavList items={NAV_LEFT} />
          </nav>
        </div>

        <div className={styles.brand}>
          <HeaderBrand />
        </div>

        <div className={styles.navRight}>
          <nav aria-label="Seções da página, fim">
            <HeaderNavList items={NAV_RIGHT} />
          </nav>
        </div>
      </div>

      <div className={styles.crown}>
        <HeaderCta />
      </div>
    </div>
  );
}
