"use client";

import { usePathname } from "next/navigation";
import { useRef, type CSSProperties } from "react";
import CurtainLink from "@/app/_shared/overlays/CurtainLink/CurtainLink";
import { usePillIndicator } from "@/app/_shared/site-header/header-hooks/usePillIndicator";
import { ACCOUNT_TABS } from "@/app/_shared/site-header/header-utils/header-items";
import styles from "./AccountTabs.module.scss";

/*
 * As abas do header nas páginas da conta. A pílula tem o visual da lista da
 * landing (HeaderNavList); só muda o que é ativo: aqui é a página
 * (aria-current="page"), lá é a seção visível.
 */
export default function AccountTabs() {
  const pathname = usePathname();
  const rootRef = useRef<HTMLDivElement>(null);
  usePillIndicator(rootRef, '[aria-current="page"]', pathname);

  return (
    <nav aria-label="Páginas da conta">
      <div ref={rootRef} className={styles.root} style={{ "--ind-o": 0 } as CSSProperties}>
        <span className={styles.indicator} aria-hidden="true" />
        <ul className={styles.list}>
          {ACCOUNT_TABS.map((tab) => (
            <li key={tab.id}>
              <CurtainLink
                href={tab.href}
                className={styles.link}
                aria-current={pathname.startsWith(tab.href) ? "page" : undefined}
              >
                {tab.label}
              </CurtainLink>
            </li>
          ))}
        </ul>
      </div>
    </nav>
  );
}
