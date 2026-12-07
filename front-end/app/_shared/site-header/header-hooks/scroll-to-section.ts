import { goToSection } from "../../lib/section-nav";
import { NAV_ITEMS } from "../header-utils/header-items";

/*
 * Vai para a seção do header pelo id, levando o rótulo dela para o
 * goToSection (é o texto da cortina nos saltos longos). Devolve false quando
 * a seção não existe na página, para o link seguir normal.
 */
export function scrollToSection(id: string): boolean {
  const item = NAV_ITEMS.find((entry) => entry.id === id);
  return goToSection(id, item?.label ?? "");
}
