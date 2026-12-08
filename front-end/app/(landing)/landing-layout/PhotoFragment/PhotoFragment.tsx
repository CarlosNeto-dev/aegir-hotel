"use client";

import Image from "next/image";
import { useRef, type CSSProperties } from "react";
import { PHOTO_LEVEL_ATTR } from "@/app/_shared/lib/photo-level-script";
import { usePhotoLevel } from "@/app/_shared/panels/settings-panel/settings-hooks/usePhotoLevel";
import {
  photoSrc,
  shardPath,
  type Shard,
} from "@/app/_shared/lib/data/places";
import styles from "./PhotoFragment.module.scss";

/*
 * De onde vem a foto: um nome de public/photos (`photo`) ou um endereço
 * pronto (`src`, como o foto_url do catálogo). Um dos dois, nunca ambos.
 */
type PhotoSource = { photo: string; src?: never } | { src: string; photo?: never };

/* `shard` é o polígono de recorte da foto, usado no formato "Fragmentos". */
type PhotoFragmentProps = PhotoSource & {
  shard: Shard;
  alt: string;
  sizes: string;
  priority?: boolean;
  className?: string;
  /* Chamado quando a foto chegou (ou falhou): quem troca fotos espera por ele. */
  onLoad?: () => void;
};

/* Um endereço de outro site não passa pelo otimizador do Next (precisaria de remotePatterns). */
const EXTERNAL = /^https?:\/\//;

/*
 * Uma foto no formato escolhido nos Ajustes. O polígono vai sempre em
 * --shard, e o CSS só recorta por ele no formato "Fragmentos". O onError
 * chama o mesmo onLoad, para quem espera a foto não ficar preso se ela falhar.
 * O arquivo segue o peso escolhido em "Gráficos" (usePhotoLevel).
 */
export default function PhotoFragment({
  photo,
  src,
  shard,
  alt,
  sizes,
  priority = false,
  className = "",
  onLoad,
}: PhotoFragmentProps) {
  const url = photo === undefined ? src : photoSrc(photo);
  const image = useRef<HTMLImageElement>(null);
  const level = usePhotoLevel(sizes, image);

  return (
    <span
      className={`${styles.root} ${className}`}
      style={{ "--shard": shardPath(shard) } as CSSProperties}
    >
      <Image
        ref={image}
        className={styles.image}
        src={url}
        alt={alt}
        fill
        sizes={level.sizes}
        quality={level.quality}
        priority={priority}
        unoptimized={EXTERNAL.test(url)}
        onLoad={onLoad}
        onError={onLoad}
        {...{ [PHOTO_LEVEL_ATTR]: "" }}
        // O script do <head> já pôs o sizes e a qualidade no nível; o React escreve o mesmo logo depois.
        suppressHydrationWarning
      />
    </span>
  );
}
