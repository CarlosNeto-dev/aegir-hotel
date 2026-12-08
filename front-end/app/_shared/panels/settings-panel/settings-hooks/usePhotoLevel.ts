"use client";

import { useRef, type RefObject } from "react";
import { PHOTO_QUALITY, photoSizes, type PhotoQualityId } from "@/app/_shared/lib/photo-quality";
import { useOptionalSettings } from "../SettingsProvider/SettingsProvider";
import { DEFAULT_SETTINGS } from "../settings-utils/settings-options";

/* O sizes e a qualidade que uma foto do next/image deve pedir. */
export type PhotoLevel = { sizes: string; quality: number };

/*
 * O peso das fotos escolhido em "Gráficos". Até os Ajustes salvos chegarem
 * (e no servidor), o Médio: o mesmo HTML dos dois lados.
 */
export function usePhotoQuality(): PhotoQualityId {
  const context = useOptionalSettings();
  return context?.ready ? context.settings.photoQuality : DEFAULT_SETTINGS.photoQuality;
}

/* A qualidade do arquivo que a <img> escolheu (o q= do endereço do otimizador). */
function chosenQuality(image: HTMLImageElement): number | null {
  const match = /[?&]q=(\d+)/.exec(image.currentSrc);
  return match ? Number(match[1]) : null;
}

/*
 * O sizes e a qualidade de uma foto no peso escolhido em "Gráficos".
 *
 * O servidor não lê os Ajustes: ele manda o Médio. Até os salvos chegarem, o
 * cliente repete isso, para a hidratação bater. As fotos marcadas com
 * PHOTO_LEVEL_ATTR já foram postas no nível pelo script do <head> antes de
 * baixar; quando os Ajustes chegam, o React escreve o mesmo texto e nada é
 * pedido de novo. Uma foto que começou a baixar no Médio (sem a marca, ou
 * que não era lazy) fica com o arquivo que tem, para não baixar duas vezes;
 * ela troca só se a pessoa mudar o nível depois. `image` é a <img>.
 */
export function usePhotoLevel(sizes: string, image?: RefObject<HTMLImageElement | null>): PhotoLevel {
  const context = useOptionalSettings();
  // O nível com que esta foto já tinha começado a baixar no Médio; null se não foi assim.
  const started = useRef<PhotoQualityId | null | undefined>(undefined);
  const base: PhotoLevel = { sizes, quality: PHOTO_QUALITY[DEFAULT_SETTINGS.photoQuality] };

  if (!context?.ready) return base;

  const level = context.settings.photoQuality;
  const leveled: PhotoLevel = {
    sizes: photoSizes(sizes, level, window.devicePixelRatio),
    quality: PHOTO_QUALITY[level],
  };
  if (started.current === undefined) {
    const img = image?.current;
    const atLevel =
      img?.getAttribute("sizes") === leveled.sizes && chosenQuality(img) === leveled.quality;
    started.current = img?.currentSrc && !atLevel ? level : null;
  }
  if (started.current === level) return base;
  started.current = null;

  return leveled;
}
