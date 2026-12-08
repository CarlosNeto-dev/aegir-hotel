import { useContext } from "react";
import { PanelContext, type PanelContextValue } from "./PanelProvider";

/* Os painéis abertos e as ações deles. Fora do PanelProvider, é erro de montagem. */
export function usePanels(): PanelContextValue {
  const context = useContext(PanelContext);
  if (!context) {
    throw new Error("usePanels precisa estar dentro do PanelProvider");
  }
  return context;
}
