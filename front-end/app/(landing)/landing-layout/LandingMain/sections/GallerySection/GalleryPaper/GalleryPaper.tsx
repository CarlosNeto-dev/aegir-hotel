import { photoSrc, thumbSrc } from "@/app/_shared/lib/data/photo-paths";
import styles from "./GalleryPaper.module.scss";

type GalleryPaperProps = {
  file: string;
  alt: string;
  sizes: string;
  className?: string;
  /* O detalhe carrega na hora: ele já está na tela quando a foto troca. */
  eager?: boolean;
};

/*
 * Uma cópia impressa: a foto 3:2 com uma borda fina de papel. A miniatura
 * de 640 px serve à pilha e à grade; a foto inteira, ao detalhe.
 */
export default function GalleryPaper({ file, alt, sizes, className = "", eager = false }: GalleryPaperProps) {
  return (
    <span className={`${styles.root} ${className}`}>
      <img
        src={photoSrc(file)}
        srcSet={`${thumbSrc(file)} 640w, ${photoSrc(file)} 1536w`}
        sizes={sizes}
        alt={alt}
        loading={eager ? "eager" : "lazy"}
        decoding="async"
        draggable={false}
      />
    </span>
  );
}
