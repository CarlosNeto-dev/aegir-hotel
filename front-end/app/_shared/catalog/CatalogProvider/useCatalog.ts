import { useContext } from "react";
import type { AccommodationTypesResult } from "@/app/_shared/lib/api/hooks/useAccommodationTypes";
import { CatalogContext } from "./CatalogProvider";

/* O catálogo da página. Fora do CatalogProvider é erro de montagem, não um estado vazio. */
export function useCatalog(): AccommodationTypesResult {
  const catalog = useContext(CatalogContext);
  if (!catalog) throw new Error("useCatalog precisa estar dentro do CatalogProvider");
  return catalog;
}
