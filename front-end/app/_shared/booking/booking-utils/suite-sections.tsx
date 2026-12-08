import type { ReactNode } from "react";
import { plural } from "@/app/_shared/lib/data/number-words";
import { guestFacts, type SuiteView } from "@/app/_shared/lib/data/suite-details";
import PanelContent, { amenityItems } from "@/app/_shared/booking/PanelContent/PanelContent";
import SuiteFacts from "@/app/_shared/booking/SuiteFacts/SuiteFacts";

/* As três partes dos detalhes: os fatos, o que a suíte tem e o percurso com as regras. */
export type SectionId = "facts" | "amenities" | "rules";

/*
 * Uma parte dos detalhes da suíte. A mesma fonte serve às gavetas do
 * computador (title e hint) e às abas do celular (tabLabel, mais curto).
 */
export type SuiteSection = {
  id: SectionId;
  title: string;
  tabLabel: string;
  hint: string | null;
  content: ReactNode;
};

/* "60 m² · Até 2": a área (quando o front sabe, sem o terraço) e os hóspedes da API. */
function factsHint(suite: SuiteView): string {
  return guestFacts(suite.details, suite.capacity)
    .filter(([label]) => label === "Área" || label === "Hóspedes")
    .map(([, value]) => value.split(" + ")[0])
    .join(" · ");
}

/* As três partes, na ordem da tela. */
export function suiteSections(suite: SuiteView): SuiteSection[] {
  const items = amenityItems(suite).length;
  return [
    { id: "facts", title: "A suíte", tabLabel: "A suíte", hint: factsHint(suite), content: <SuiteFacts suite={suite} /> },
    {
      id: "amenities",
      title: "O que a suíte tem",
      tabLabel: "O que tem",
      hint: plural(items, "item", "itens"),
      content: <PanelContent id="amenities" suite={suite} />,
    },
    {
      id: "rules",
      title: "Percurso e regras",
      tabLabel: "Percurso",
      hint: null,
      content: <PanelContent id="rules" suite={suite} />,
    },
  ];
}
