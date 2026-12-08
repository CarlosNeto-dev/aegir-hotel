"use client";

import { useEffect, useState } from "react";
import { anchorTop } from "@/app/_shared/lib/section-nav";
import { onScrollFrame } from "@/app/_shared/lib/scroll-frame";
import { NAV_ITEMS, type SectionId } from "@/app/_shared/site-header/header-utils/header-items";

/* A linha de leitura (45% da tela): a seção que a cruza é a ativa. O aside usa a mesma. */
export const READING_LINE = 0.45;

/*
 * A seção da landing que passou da linha de leitura, refeita a cada quadro de
 * rolagem. Desligado (fora da landing), devolve null: nenhuma seção ativa.
 */
export function useActiveSection(enabled: boolean): SectionId | null {
  const [activeId, setActiveId] = useState<SectionId | null>(null);

  useEffect(() => {
    if (!enabled) {
      setActiveId(null);
      return;
    }

    return onScrollFrame(() => {
      const line = window.scrollY + window.innerHeight * READING_LINE;
      let current: SectionId = NAV_ITEMS[0].id;

      NAV_ITEMS.forEach((item) => {
        const top = anchorTop(item.id);
        if (top !== null && top <= line) current = item.id;
      });

      setActiveId(current);
    });
  }, [enabled]);

  return activeId;
}
