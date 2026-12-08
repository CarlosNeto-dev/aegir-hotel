"use client";

import { photoThumb } from "@/app/_shared/lib/data/photo-paths";
import type { SuiteViewPhoto } from "@/app/_shared/lib/data/suite-details";
import styles from "./SuiteThumbs.module.scss";

type SuiteThumbsProps = {
  photos: readonly SuiteViewPhoto[];
  index: number;
  onIndex: (index: number) => void;
};

/* O nome do botão diz a posição e o cômodo ("Foto 2 de 3: quarto"); a foto só da API não tem cômodo. */
function thumbLabel(position: number, total: number, room: string): string {
  const label = `Foto ${position} de ${total}`;
  return room ? `${label}: ${room}` : label;
}

/*
 * As miniaturas da capa do celular: cada foto inteira, pequena, para pular
 * direto para ela (as setas só andam uma por vez). A da tela é a marcada
 * (aria-current). Com uma foto só não há o que escolher, e nada aparece.
 */
export default function SuiteThumbs({ photos, index, onIndex }: SuiteThumbsProps) {
  if (photos.length < 2) return null;

  return (
    <ul className={styles.list} aria-label="Fotos da suíte">
      {photos.map((photo, position) => (
        <li key={photo.src} className={styles.item}>
          <button
            type="button"
            className={styles.thumb}
            aria-label={thumbLabel(position + 1, photos.length, photo.room)}
            aria-current={position === index ? "true" : undefined}
            onClick={() => onIndex(position)}
          >
            <img className={styles.photo} src={photoThumb(photo.src)} alt="" loading="lazy" decoding="async" />
          </button>
        </li>
      ))}
    </ul>
  );
}
