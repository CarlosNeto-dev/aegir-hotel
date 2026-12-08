"use client";

import { useOptionalSettings } from "@/app/_shared/panels/settings-panel/SettingsProvider/useOptionalSettings";
import { isPhoneHeader, LARGE_TEXT_BAND_QUERY, PHONE_QUERY } from "./header-cut";
import { useMediaQuery } from "./useMediaQuery";

/*
 * A versão do celular vale agora? A mesma decisão do CSS do header
 * (below-header-desktop): abaixo de 880 px, ou até 1023 px com texto Grande
 * ou Maior. A página da suíte usa isto para trocar de versão junto com o
 * header. false no servidor, como o useMediaQuery.
 */
export function usePhoneHeader(): boolean {
  const narrow = useMediaQuery(PHONE_QUERY);
  const inBand = useMediaQuery(LARGE_TEXT_BAND_QUERY);
  const textSize = useOptionalSettings()?.settings.textSize;
  return isPhoneHeader(narrow, inBand, textSize);
}
