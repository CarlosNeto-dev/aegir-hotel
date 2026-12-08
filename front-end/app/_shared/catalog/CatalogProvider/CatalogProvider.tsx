"use client";

import { usePathname } from "next/navigation";
import { createContext, type ReactNode } from "react";
import {
  useAccommodationTypes,
  type AccommodationTypesResult,
} from "@/app/_shared/lib/api/hooks/useAccommodationTypes";

/* null só fora do CatalogProvider: o useCatalog transforma isso em erro. */
export const CatalogContext = createContext<AccommodationTypesResult | null>(null);

type CatalogProviderProps = {
  children: ReactNode;
  /*
   * Só busca nas rotas que começam por este caminho. O layout raiz usa assim
   * para as páginas da reserva: o provider fica sempre na árvore (trocar de
   * rota não remonta o header nem os painéis), mas só pede o catálogo ali.
   */
  onlyUnder?: string;
};

/*
 * Uma busca só do catálogo para a tela inteira, então um "Tentar novamente"
 * atualiza todos que leem. Na landing ele fica na página (seções, rodapé e
 * TV); nas páginas da reserva, no layout raiz, porque o header (as etapas
 * com o nome da suíte) mora fora da página. Assim a lista e a página da
 * suíte dividem a mesma resposta com o header, e passar de uma para a outra
 * não busca de novo. As outras rotas não buscam o catálogo sem precisar.
 */
export default function CatalogProvider({ children, onlyUnder }: CatalogProviderProps) {
  const pathname = usePathname();
  const enabled = !onlyUnder || (pathname ?? "").startsWith(onlyUnder);
  const catalog = useAccommodationTypes(enabled);

  return <CatalogContext.Provider value={catalog}>{children}</CatalogContext.Provider>;
}
