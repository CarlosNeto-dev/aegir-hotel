"use client";

import { usePathname } from "next/navigation";
import { createContext, useEffect, type ReactNode } from "react";
import { setHash } from "@/app/_shared/lib/section-nav";
import type { SectionId } from "@/app/_shared/site-header/header-utils/header-items";
import { useActiveSection } from "@/app/_shared/site-header/header-hooks/useActiveSection";

export const ActiveSectionContext = createContext<SectionId | null>(null);

/*
 * Uma fonte só para a seção ativa: quem precisa dela lê daqui, em vez de cada
 * um medir a rolagem. Na landing, também escreve a seção no endereço (#id),
 * se ela existir na página.
 */
export default function ActiveSectionProvider({
  children,
}: {
  children: ReactNode;
}) {
  const pathname = usePathname();
  const activeId = useActiveSection(pathname === "/");

  useEffect(() => {
    if (!activeId || pathname !== "/") return;
    if (document.getElementById(activeId)) setHash(activeId);
  }, [activeId, pathname]);

  return (
    <ActiveSectionContext.Provider value={activeId}>
      {children}
    </ActiveSectionContext.Provider>
  );
}
