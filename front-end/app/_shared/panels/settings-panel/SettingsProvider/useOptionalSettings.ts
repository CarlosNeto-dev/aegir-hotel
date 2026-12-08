import { useContext } from "react";
import { SettingsContext, type SettingsContextValue } from "./SettingsProvider";

/*
 * Os Ajustes, ou null fora do SettingsProvider. Para quem só lê um valor e
 * tem um padrão próprio (as fotos, que também aparecem em testes soltos).
 */
export function useOptionalSettings(): SettingsContextValue | null {
  return useContext(SettingsContext);
}
