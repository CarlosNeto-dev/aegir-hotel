"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useId, useRef } from "react";
import { CTA } from "@/app/_shared/lib/pages";
import { usePanels } from "../../panels/PanelProvider/PanelProvider";
import { useMenuFocus } from "../header-hooks/useMenuFocus";
import { ACCOUNT_TABS, ACTIONS } from "../header-utils/header-items";
import HeaderBrand from "../header-utils/HeaderBrand/HeaderBrand";
import { IconClose, IconMenu } from "../header-utils/HeaderIcons/HeaderIcons";
import styles from "./SiteHeaderMobileAccount.module.scss";

/*
 * A largura em que o menu fecha sozinho: o $header-desktop do SCSS, vindo
 * pelo :export do módulo, como no SiteHeaderMobile.
 */
const DESKTOP_HEADER_QUERY = `(min-width: ${styles.headerDesktop})`;

/*
 * O header do celular nas páginas da conta. O leque de cartões é das seções
 * da landing; aqui o menu é uma lista simples: as páginas da conta, os
 * "Dados da conta" (que abrem o painel) e o Reservar.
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
                  <Link
                    href={tab.href}
                    className={styles.item}
                    aria-current={pathname.startsWith(tab.href) ? "page" : undefined}
                    onClick={close}
                  >
                    {tab.label}
                  </Link>
                </li>
              ))}
              <li>
                <button
                  type="button"
                  className={styles.item}
                  aria-haspopup="dialog"
                  aria-controls={ACTIONS.accountData.controls}
                  onClick={() => open("account")}
                >
                  {ACTIONS.accountData.label}
                </button>
              </li>
            </ul>
          </nav>

          <div className={styles.foot}>
            <Link href={CTA.href} className={styles.cta} onClick={close}>
              {CTA.label}
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
