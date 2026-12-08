import { goToSection } from "@/app/_shared/lib/section-nav";
import { NAV_ITEMS } from "@/app/_shared/site-header/header-utils/header-items";

/* O nome de uma seção da landing, que a cortina mostra ("Indo para …"). */
export function sectionLabel(id: string): string {
  return NAV_ITEMS.find((entry) => entry.id === id)?.label ?? "";
}

/*
 * Vai para a seção do header pelo id, levando o rótulo dela para o
 * goToSection (é o texto da cortina nos saltos longos). Devolve false quando
 * a seção não existe na página, para o link seguir normal.
 */
export function scrollToSection(id: string): boolean {
  return goToSection(id, sectionLabel(id));
}
