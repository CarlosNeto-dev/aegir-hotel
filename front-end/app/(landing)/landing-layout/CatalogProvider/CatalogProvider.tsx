"use client";

import { createContext, useContext, type ReactNode } from "react";
import {
  useAccommodationTypes,
  type AccommodationTypesResult,
} from "@/app/_shared/lib/api/hooks/useAccommodationTypes";

/* null só fora do CatalogProvider: o useCatalog transforma isso em erro. */
const CatalogContext = createContext<AccommodationTypesResult | null>(null);

/* O catálogo da landing. Fora do CatalogProvider é erro de montagem, não um estado vazio. */
export function useCatalog(): AccommodationTypesResult {
  const catalog = useContext(CatalogContext);
  if (!catalog) throw new Error("useCatalog precisa estar dentro do CatalogProvider");
  return catalog;
}

/*
 * Uma busca só do catálogo para a landing inteira: seções, rodapé e TV leem
 * o mesmo resultado, então um "Tentar novamente" atualiza todos. Fica na
 * página da landing, e não no layout raiz, para as outras rotas não buscarem
 * o catálogo sem precisar.
 */
export default function CatalogProvider({ children }: { children: ReactNode }) {
  const catalog = useAccommodationTypes();

  return <CatalogContext.Provider value={catalog}>{children}</CatalogContext.Provider>;
}
