"use client";

import { usePathname } from "next/navigation";
import { useRef } from "react";
import { usePanels } from "../../panels/PanelProvider/PanelProvider";
import { useHeaderHidden } from "../header-hooks/useHeaderHidden";
import HeaderAccount from "../header-utils/HeaderAccount/HeaderAccount";
import HeaderBrand from "../header-utils/HeaderBrand/HeaderBrand";
import { getHeaderVersion } from "../header-utils/header-routes";
import SiteHeaderBooking from "../SiteHeaderBooking/SiteHeaderBooking";
import SiteHeaderDesktop from "../SiteHeaderDesktop/SiteHeaderDesktop";
import SiteHeaderMobile from "../SiteHeaderMobile/SiteHeaderMobile";
import SiteHeaderMobileAccount from "../SiteHeaderMobileAccount/SiteHeaderMobileAccount";
import SiteHeaderTV from "../SiteHeaderTV/SiteHeaderTV";
import styles from "./SiteHeaderLayout.module.scss";

/*
 * A rota escolhe a versão do header (header-routes.ts); as peças são as
 * mesmas. data-site-header marca a raiz (a pílula e a conta) para quem leva
 * o foco do controle remoto até aqui (useCardKeys, em Dados da conta).
 */
export default function SiteHeaderLayout() {
  const rootRef = useRef<HTMLDivElement>(null);
  const { layer } = usePanels();
  const hidden = useHeaderHidden(rootRef, layer !== null);
  const pathname = usePathname();
  const version = getHeaderVersion(pathname);

  return (
    <div
      ref={rootRef}
      className={styles.root}
      data-site-header=""
      data-version={version}
      data-hidden={hidden || undefined}
    >
      <header className={styles.header} data-theme-piece="">
        {version === "landing" && (
          <>
            <SiteHeaderDesktop />
            <SiteHeaderTV />
            <SiteHeaderMobile />
          </>
        )}

        {version === "account" && (
          <>
            <SiteHeaderDesktop version="account" />
            <SiteHeaderMobileAccount />
          </>
        )}

        {version === "booking" && <SiteHeaderBooking />}

        {/* Só a marca: a página não oferece outro caminho além de voltar ao início. */}
        {version === "brand" && (
          <div className={styles.brandOnly}>
            <HeaderBrand />
          </div>
        )}
      </header>

      {/* A conta mora fora da pílula, num círculo só dela, no canto direito. */}
      <HeaderAccount className={styles.account} />
    </div>
  );
}
