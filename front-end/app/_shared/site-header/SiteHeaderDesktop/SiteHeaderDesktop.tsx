import AccountTabs from "../header-utils/AccountTabs/AccountTabs";
import HeaderBrand from "../header-utils/HeaderBrand/HeaderBrand";
import HeaderCta from "../header-utils/HeaderCta/HeaderCta";
import HeaderNavList from "../header-utils/HeaderNavList/HeaderNavList";
import styles from "./SiteHeaderDesktop.module.scss";

type SiteHeaderDesktopProps = {
  /* "landing": as seções da página. "account": as abas da conta. */
  version?: "landing" | "account";
};

/*
 * A pílula de computador: a marca, o meio (as seções da landing ou as abas da
 * conta) e o Reservar.
 */
export default function SiteHeaderDesktop({ version = "landing" }: SiteHeaderDesktopProps) {
  return (
    <div className={styles.root} data-version={version}>
      <div className={styles.brand}>
        <HeaderBrand />
      </div>

      <div className={styles.nav}>
        {version === "account" ? (
          <AccountTabs />
        ) : (
          <nav aria-label="Seções da página">
            <HeaderNavList />
          </nav>
        )}
      </div>

      <div className={styles.actions}>
        <HeaderCta />
      </div>
    </div>
  );
}
