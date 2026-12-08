"use client";

import { usePathname } from "next/navigation";
import { useId, useRef } from "react";
import { CTA } from "@/app/_shared/lib/pages";
import CurtainLink from "@/app/_shared/overlays/CurtainLink/CurtainLink";
import { usePanels } from "@/app/_shared/panels/PanelProvider/usePanels";
import { useMenuFocus } from "@/app/_shared/site-header/header-hooks/useMenuFocus";
import { ACCOUNT_TABS } from "@/app/_shared/site-header/header-utils/header-items";
import HeaderBrand from "@/app/_shared/site-header/header-utils/HeaderBrand/HeaderBrand";
import { IconClose, IconMenu } from "@/app/_shared/site-header/header-utils/HeaderIcons/HeaderIcons";
import { DESKTOP_HEADER_QUERY } from "@/app/_shared/lib/device/header-cut";
import styles from "./SiteHeaderMobileAccount.module.scss";

/*
 * O header do celular nas páginas da conta. O leque de cartões é das seções
 * da landing; aqui o menu é uma lista simples: as páginas da conta (Dados
 * da conta inclusive) e o Reservar.
 */
export default function SiteHeaderMobileAccount() {
  const menuId = useId();
  const pathname = usePathname();
  const { layer, open, close } = usePanels();
  const isOpen = layer === "menu";
  const toggleRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  /* Menu aberto: o foco vai para a primeira página (o resto do teclado está no useMenuFocus). */
  useMenuFocus({
    isOpen,
    containerRef: toggleRef,
    buttonRef,
    close,
    initialFocus: "nav a",
    desktopQuery: DESKTOP_HEADER_QUERY,
  });

  return (
    <div className={styles.root}>
      <div className={styles.brand}>
        <HeaderBrand />
      </div>

      <div ref={toggleRef} className={styles.toggle}>
        <button
          ref={buttonRef}
          type="button"
          className={styles.button}
          aria-expanded={isOpen}
          aria-controls={menuId}
          onClick={() => (isOpen ? close() : open("menu"))}
        >
          {isOpen ? <IconClose /> : <IconMenu />}
          <span>{isOpen ? "Fechar" : "Menu"}</span>
        </button>

        <div id={menuId} className={`${styles.menu} ${isOpen ? styles.open : ""}`}>
          <nav aria-label="Páginas da conta">
            <ul className={styles.list}>
              {ACCOUNT_TABS.map((tab) => (
                <li key={tab.id}>
                  <CurtainLink
                    href={tab.href}
                    className={styles.item}
                    aria-current={pathname.startsWith(tab.href) ? "page" : undefined}
                    onClick={close}
                  >
                    {tab.label}
                  </CurtainLink>
                </li>
              ))}
            </ul>
          </nav>

          <div className={styles.foot}>
            <CurtainLink href={CTA.href} className={styles.cta} onClick={close}>
              {CTA.label}
            </CurtainLink>
          </div>
        </div>
      </div>
    </div>
  );
}
