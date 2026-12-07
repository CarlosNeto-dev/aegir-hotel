"use client";

import { useRef, type CSSProperties } from "react";
import { useActiveId } from "../../header-hooks/ActiveSectionProvider";
import { usePillIndicator } from "../../header-hooks/usePillIndicator";
import { NAV_ITEMS, type NavItem } from "../header-items";
import SectionLink from "../SectionLink/SectionLink";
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
