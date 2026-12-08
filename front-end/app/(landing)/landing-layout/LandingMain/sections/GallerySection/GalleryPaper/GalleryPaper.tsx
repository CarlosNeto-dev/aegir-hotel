"use client";

import { getImageProps } from "next/image";
import { useRef } from "react";
import { photoSrc } from "@/app/_shared/lib/data/photo-paths";
import { PHOTO_LEVEL_ATTR } from "@/app/_shared/lib/photo-level-script";
import { usePhotoLevel } from "@/app/_shared/panels/settings-panel/settings-hooks/usePhotoLevel";
import styles from "./GalleryPaper.module.scss";

type GalleryPaperProps = {
  file: string;
  alt: string;
  sizes: string;
  className?: string;
  /* O detalhe carrega na hora: ele já está na tela quando a foto troca. */
  eager?: boolean;
};

/* A largura e a altura da maior parte das fotos de public/photos (o otimizador precisa de uma). */
const WIDTH = 1536;
const HEIGHT = 1024;

/*
 * Uma cópia impressa: a foto 3:2 com uma borda fina de papel. A foto passa
 * pelo otimizador do Next: o navegador escolhe a largura pelo `sizes` de quem
 * usa a cópia (a pilha, a grade ou o detalhe), no peso escolhido em
 * "Gráficos". Antes, a pilha baixava a foto inteira (1536 px, até 400 KB)
 * para uma cópia de 268 px no celular.
 */
export default function GalleryPaper({ file, alt, sizes, className = "", eager = false }: GalleryPaperProps) {
  const image = useRef<HTMLImageElement>(null);
  const level = usePhotoLevel(sizes, image);
  // A largura, a altura e o estilo do Next saem: o CSS da cópia já dá o tamanho e o 3:2.
  const {
    props: { width: _width, height: _height, style: _style, ...props },
  } = getImageProps({
    src: photoSrc(file),
    alt,
    width: WIDTH,
    height: HEIGHT,
    sizes: level.sizes,
    quality: level.quality,
    loading: eager ? "eager" : "lazy",
  });

  return (
    <span className={`${styles.root} ${className}`}>
      {/* O script do <head> já pôs o sizes e a qualidade no nível; o React escreve o mesmo logo depois. */}
      <img
        ref={image}
        {...props}
        {...{ [PHOTO_LEVEL_ATTR]: "" }}
        alt={alt}
        draggable={false}
        suppressHydrationWarning
      />
    </span>
  );
}
