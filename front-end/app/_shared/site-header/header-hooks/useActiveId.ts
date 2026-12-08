import { useContext } from "react";
import { ActiveSectionContext } from "@/app/_shared/site-header/ActiveSectionProvider/ActiveSectionProvider";
import type { SectionId } from "@/app/_shared/site-header/header-utils/header-items";

/* A seção ativa da landing (null quando não há uma, como fora dela). */
export function useActiveId(): SectionId | null {
  return useContext(ActiveSectionContext);
}
