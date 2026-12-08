import AccountTabs from "@/app/_shared/site-header/header-utils/AccountTabs/AccountTabs";
import HeaderBrand from "@/app/_shared/site-header/header-utils/HeaderBrand/HeaderBrand";
import HeaderCta from "@/app/_shared/site-header/header-utils/HeaderCta/HeaderCta";
import HeaderNavList from "@/app/_shared/site-header/header-utils/HeaderNavList/HeaderNavList";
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
