"use client";

import type { PhotoQualityId } from "@/app/_shared/lib/photo-quality";
import { useOptionalSettings } from "@/app/_shared/panels/settings-panel/SettingsProvider/useOptionalSettings";
import { DEFAULT_SETTINGS } from "@/app/_shared/panels/settings-panel/settings-utils/settings-options";

/*
 * O peso das fotos escolhido em "Gráficos". Até os Ajustes salvos chegarem
 * (e no servidor), o Médio: o mesmo HTML dos dois lados.
 */
export function usePhotoQuality(): PhotoQualityId {
  const context = useOptionalSettings();
  return context?.ready ? context.settings.photoQuality : DEFAULT_SETTINGS.photoQuality;
}
