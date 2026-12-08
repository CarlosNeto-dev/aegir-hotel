import { useContext } from "react";
import { SettingsContext, type SettingsContextValue } from "./SettingsProvider";

/* Os Ajustes e as ações deles. Fora do SettingsProvider, é erro de montagem. */
export function useSettings(): SettingsContextValue {
  const context = useContext(SettingsContext);
  if (!context) {
    throw new Error("useSettings precisa estar dentro do SettingsProvider");
  }
  return context;
}
