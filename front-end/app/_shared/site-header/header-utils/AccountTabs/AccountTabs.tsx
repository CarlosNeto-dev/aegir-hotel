"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRef, type CSSProperties } from "react";
import { usePanels } from "../../../panels/PanelProvider/PanelProvider";
import { usePillIndicator } from "../../header-hooks/usePillIndicator";
import { ACCOUNT_TABS, ACTIONS } from "../header-items";
import styles from "../HeaderNavList/HeaderNavList.module.scss";

/*
 * As abas do header nas páginas da conta. Usam as classes da lista da landing
 * (HeaderNavList), então a pílula tem o mesmo visual; só muda o que é ativo:
 * aqui é a página (aria-current="page"), lá é a seção visível.
 */
export default function AccountTabs() {
  const pathname = usePathname();
  const { layer, toggle } = usePanels();
  const rootRef = useRef<HTMLDivElement>(null);
  usePillIndicator(rootRef, '[aria-current="page"]', pathname);

  return (
    <nav aria-label="Páginas da conta">
      <div ref={rootRef} className={styles.root} style={{ "--ind-o": 0 } as CSSProperties}>
        <span className={styles.indicator} aria-hidden="true" />
        <ul className={styles.list}>
          {ACCOUNT_TABS.map((tab) => (
            <li key={tab.id}>
              <Link
                href={tab.href}
                className={styles.link}
                aria-current={pathname.startsWith(tab.href) ? "page" : undefined}
              >
                {tab.label}
              </Link>
            </li>
          ))}
          <li>
            <button
              type="button"
              className={styles.link}
              aria-haspopup="dialog"
              aria-controls={ACTIONS.accountData.controls}
              aria-expanded={layer === "account"}
              onClick={() => toggle("account")}
            >
              {ACTIONS.accountData.label}
            </button>
          </li>
        </ul>
      </div>
    </nav>
  );
}
