"use client";

import { usePathname } from "next/navigation";
import { useRef } from "react";
import { usePanels } from "@/app/_shared/panels/PanelProvider/usePanels";
import { useHeaderHidden } from "@/app/_shared/site-header/header-hooks/useHeaderHidden";
import HeaderAccount from "@/app/_shared/site-header/header-utils/HeaderAccount/HeaderAccount";
import HeaderBrand from "@/app/_shared/site-header/header-utils/HeaderBrand/HeaderBrand";
import { getHeaderVersion } from "@/app/_shared/site-header/header-utils/header-routes";
import SiteHeaderBooking from "@/app/_shared/site-header/SiteHeaderBooking/SiteHeaderBooking";
import SiteHeaderDesktop from "@/app/_shared/site-header/SiteHeaderDesktop/SiteHeaderDesktop";
import SiteHeaderMobile from "@/app/_shared/site-header/SiteHeaderMobile/SiteHeaderMobile";
import SiteHeaderMobileAccount from "@/app/_shared/site-header/SiteHeaderMobileAccount/SiteHeaderMobileAccount";
import SiteHeaderTv from "@/app/_shared/site-header/SiteHeaderTv/SiteHeaderTv";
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
            <SiteHeaderTv />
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
