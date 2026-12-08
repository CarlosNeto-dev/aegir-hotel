"use client";

import { useRef, type CSSProperties } from "react";
import { useActiveId } from "@/app/_shared/site-header/header-hooks/useActiveId";
import { usePillIndicator } from "@/app/_shared/site-header/header-hooks/usePillIndicator";
import { NAV_ITEMS, type NavItem } from "@/app/_shared/site-header/header-utils/header-items";
import SectionLink from "@/app/_shared/site-header/header-utils/SectionLink/SectionLink";
import styles from "./HeaderNavList.module.scss";

type HeaderNavListProps = {
  /* A TV passa só um lado do menu (NAV_LEFT ou NAV_RIGHT). */
  items?: readonly NavItem[];
};

/*
 * A lista de seções da landing, com a pílula que desliza até a seção ativa
 * (aria-current="location").
 */
export default function HeaderNavList({ items = NAV_ITEMS }: HeaderNavListProps) {
  const activeId = useActiveId();
  const rootRef = useRef<HTMLDivElement>(null);
  usePillIndicator(rootRef, '[aria-current="location"]', activeId);

  return (
    <div
      ref={rootRef}
      className={styles.root}
      style={{ "--ind-o": 0 } as CSSProperties}
    >
      <span className={styles.indicator} aria-hidden="true" />
      <ul className={styles.list}>
        {items.map((item) => (
          <li key={item.id}>
            <SectionLink
              href={item.href}
              className={styles.link}
              aria-current={item.id === activeId ? "location" : undefined}
            >
              {item.label}
            </SectionLink>
          </li>
        ))}
      </ul>
    </div>
  );
}
